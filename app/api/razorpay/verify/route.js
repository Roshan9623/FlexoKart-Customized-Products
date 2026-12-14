import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import Product from "@/lib/models/Product";
import { getOrCreateSettings } from "@/lib/settings";
import { sendOrderEmails } from "@/lib/email";
import { markRecovered } from "@/lib/abandoned";

export async function POST(req) {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      await req.json();
    await connectDB();

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return NextResponse.json({ error: "Payment verify nahi hua. Signature mismatch." }, { status: 400 });
    }

    const order = await Order.findById(orderId);
    if (!order) return NextResponse.json({ error: "Order nahi mila." }, { status: 404 });

    // The payment must belong to THIS order (stops someone verifying a cheap
    // payment against an expensive order).
    if (!order.razorpayOrderId || order.razorpayOrderId !== razorpay_order_id) {
      return NextResponse.json({ error: "Payment is order se match nahi hua." }, { status: 400 });
    }

    // partial = advance received, balance is collected in cash on delivery
    order.paymentStatus = order.paymentMethod === "partial" ? "partially_paid" : "paid";
    order.status = "confirmed";
    order.razorpayPaymentId = razorpay_payment_id;
    order.invoiceNumber = order.orderNumber;
    await order.save();
    await markRecovered(order);

    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.qty } });
    }

    const settings = await getOrCreateSettings();
    await sendOrderEmails(order.toObject(), settings).catch(() => {});

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
