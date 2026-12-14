import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import Order from "@/lib/models/Order";
import Coupon from "@/lib/models/Coupon";
import { getOrCreateSettings } from "@/lib/settings";
import { getUserFromCookies } from "@/lib/auth";
import { resolveCustomization, roundQty } from "@/lib/customization";
import User from "@/lib/models/User";
import { validateQty, getUnitPriceForQty, calcEstimatedDelivery, generateOrderNumber } from "@/lib/pricing";
import { saveDraft } from "@/lib/abandoned";
import { getAvailableMethods, calcPartialSplit, normalizePaymentOptions } from "@/lib/paymentRules";

// Creates the order as soon as the customer submits their address + phone.
// This is intentional: even if they never complete payment / never tap the
// final "Place Order" button, this record already exists so the admin can
// see it under "Abandoned Checkouts" and call the customer.
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { items, address, paymentMethod, couponCode, gender, draftId } = body;

    if (!items || !items.length) {
      return NextResponse.json({ error: "Cart khali hai." }, { status: 400 });
    }

    const settings = await getOrCreateSettings();
    const session = await getUserFromCookies();
    const feat = settings.features || {};

    // Owner switches (Admin > Features & Controls)
    if (feat.guestCheckout === false && !session) {
      return NextResponse.json({ error: "Order karne ke liye pehle login / signup karein." }, { status: 401 });
    }
    if (feat.buyerApproval === true) {
      const buyer = session?.id ? await User.findById(session.id).select("approvalStatus").lean() : null;
      if (!buyer) {
        return NextResponse.json({ error: "Order karne ke liye login karein. Naye buyers ko approval chahiye hota hai." }, { status: 401 });
      }
      if (buyer.approvalStatus !== "approved") {
        return NextResponse.json(
          { error: buyer.approvalStatus === "rejected" ? "Aapka buyer account approve nahi hua. Support se sampark karein." : "Aapka buyer account approval ke liye pending hai. Approve hote hi aap order kar payenge." },
          { status: 403 }
        );
      }
    }

    let subtotal = 0;
    let allPrepaidEligible = true;
    let hasDigitalItem = false;
    let isFullyDigital = true;
    const orderItems = [];
    const productDocs = [];

    for (const it of items) {
      const product = await Product.findById(it.productId).select("+costPrice").lean();
      if (!product) continue;
      productDocs.push(product);
      const qty = roundQty(Number(it.qty));
      const qtyError = feat.enforceMoq === false ? (qty > 0 ? "" : `"${product.title}" ki quantity sahi nahi hai.`) : validateQty(product, qty);
      if (qtyError) return NextResponse.json({ error: qtyError }, { status: 400 });

      // customization: validated + priced on the server from the product's own definition
      let cust = { entries: [], perUnit: 0, flat: 0 };
      if (product.customization?.enabled && feat.customization !== false) {
        cust = resolveCustomization(product, it.custom);
        if (cust.error) return NextResponse.json({ error: `${product.title}: ${cust.error}` }, { status: 400 });
      }

      const { unitPrice: tierPrice } = getUnitPriceForQty(product, qty);
      const unitPrice = +(tierPrice + cust.perUnit).toFixed(2);
      subtotal += +(unitPrice * qty + cust.flat).toFixed(2);
      if (product.prepaidDiscountEligible === false) allPrepaidEligible = false;
      if (product.productType === "digital") hasDigitalItem = true;
      else isFullyDigital = false;
      orderItems.push({
        product: product._id,
        title: product.title,
        image: product.images?.[0] || "",
        price: unitPrice,
        qty,
        unitLabel: product.unitLabel || "pcs",
        flatAdd: cust.flat,
        custom: cust.entries,
        costPrice: product.costPrice || 0,
        productType: product.productType || "physical",
        digitalFileUrl: product.productType === "digital" ? product.digitalFileUrl : "",
      });
    }
    if (orderItems.length === 0) {
      return NextResponse.json({ error: "Cart ke products nahi mile." }, { status: 400 });
    }
    isFullyDigital = isFullyDigital && orderItems.length > 0;

    const minOrderValue = settings.b2b?.minOrderValue || 0;
    if (minOrderValue > 0 && subtotal < minOrderValue) {
      return NextResponse.json(
        { error: `Minimum order value ₹${minOrderValue} hai. Aur items add karein.` },
        { status: 400 }
      );
    }

    // Server-side re-validation - never trust the client for these rules.
    const required = isFullyDigital
      ? ["fullName", "phone"]
      : ["fullName", "address1", "landmark", "city", "pincode", "state", "country", "phone"];
    for (const field of required) {
      if (!address?.[field]) {
        return NextResponse.json({ error: `${field} zaroori hai.` }, { status: 400 });
      }
    }
    if (hasDigitalItem && !address?.email) {
      return NextResponse.json(
        { error: "Digital product deliver karne ke liye email zaroori hai." },
        { status: 400 }
      );
    }
    if (hasDigitalItem && paymentMethod === "cod") {
      return NextResponse.json(
        { error: "Digital products ke liye Cash on Delivery available nahi hai." },
        { status: 400 }
      );
    }

    // Is this payment method allowed for every product in the cart?
    // (admin controls: Settings > Payment Methods + product checkboxes)
    const paymentOptions = normalizePaymentOptions(settings.paymentOptions);
    const available = getAvailableMethods(paymentOptions, productDocs);
    if (!["cod", "prepaid", "partial"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Payment method galat hai." }, { status: 400 });
    }
    if (!available[paymentMethod]) {
      return NextResponse.json(
        { error: "Ye payment method is order ke liye available nahi hai. Koi aur method chuniye." },
        { status: 400 }
      );
    }

    let discount = 0;
    let appliedCoupon = "";
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), active: true });
      if (coupon && subtotal >= coupon.minOrderAmount) {
        discount = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
        appliedCoupon = coupon.code;
      }
    }

    const shippingFee = settings.freeShipping || isFullyDigital ? 0 : settings.shippingFee;
    const prepaidDiscount =
      paymentMethod === "prepaid" && allPrepaidEligible ? settings.prepaidDiscountAmount : 0;

    // Partial payment: pay `advance` online now, `balance` in cash on delivery
    let partialDiscount = 0;
    let advanceAmount = 0;
    let balanceAmount = 0;
    if (paymentMethod === "partial") {
      const split = calcPartialSplit(
        { subtotal, couponDiscount: discount, shippingFee },
        paymentOptions.partial
      );
      if (!split.valid) {
        return NextResponse.json(
          { error: "Partial payment is order par available nahi hai. Koi aur method chuniye." },
          { status: 400 }
        );
      }
      partialDiscount = split.discount;
      advanceAmount = split.advance;
      balanceAmount = split.balance;
    }

    const total = Math.max(0, subtotal - discount - prepaidDiscount - partialDiscount + shippingFee);


    const { maxDate } = calcEstimatedDelivery(
      settings.estimatedDeliveryDaysMin,
      settings.estimatedDeliveryDaysMax
    );

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: session?.id || null,
      items: orderItems,
      address,
      couponCode: appliedCoupon,
      subtotal,
      discount,
      prepaidDiscount,
      partialDiscount,
      advanceAmount,
      balanceAmount,
      shippingFee,
      total,
      paymentMethod,
      status: "pending_payment", // becomes "confirmed" only once customer finishes
      estimatedDeliveryDate: isFullyDigital ? undefined : maxDate,
      gender: gender || "unspecified",
      city: isFullyDigital ? "Digital Order" : address.city || "",
      draftId: typeof draftId === "string" ? draftId.slice(0, 80) : "",
    });

    // Customer reached the payment step: mark the auto-saved draft accordingly.
    // It is removed from Abandoned Checkouts automatically once the order is
    // confirmed (see markRecovered in confirm-cod / razorpay verify).
    if (typeof draftId === "string" && draftId) {
      await saveDraft(
        draftId,
        {
          name: address.fullName || "",
          phone: address.phone || "",
          email: address.email || "",
          address1: address.address1 || "",
          address2: address.address2 || "",
          landmark: address.landmark || "",
          city: address.city || "",
          pincode: address.pincode || "",
          state: address.state || "",
          country: address.country || "",
          gender: gender || "",
          paymentMethod,
          couponCode: appliedCoupon,
          items: orderItems.map((i) => ({
            productId: String(i.product),
            title: i.title,
            image: i.image,
            price: i.price,
            qty: i.qty,
          })),
          cartValue: subtotal,
        },
        { stage: "payment_started", orderId: order._id }
      ).catch(() => {});
    }

    return NextResponse.json({
      orderId: order._id,
      orderNumber: order.orderNumber,
      total,
      // what the customer must pay online right now
      payNow: paymentMethod === "partial" ? advanceAmount : total,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
