"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useCart } from "@/context/CartContext";
import { getUnitPriceForQty } from "@/lib/pricing";
import { calcPartialSplit } from "@/lib/paymentRules";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";
import { customExtra } from "@/lib/customization";

const SESSION_KEY = "gs_checkout_sid";

const emptyAddress = {
  fullName: "",
  address1: "",
  address2: "",
  landmark: "",
  city: "",
  pincode: "",
  state: "",
  country: "India",
  phone: "",
  email: "",
  businessName: "",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutInner />
    </Suspense>
  );
}

function CheckoutInner() {
  const { items: cartItems, clearCart, loaded, getBuyNowItem, clearBuyNowItem } = useCart();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const isBuyNow = searchParams.get("buyNow") === "1";

  const [address, setAddress] = useState(emptyAddress);
  const [gender, setGender] = useState("");
  // "Buy Now" (the express single-product checkout) defaults to prepaid,
  // same as Meesho/Flipkart - the customer can still switch to COD manually.
  // A normal cart checkout still defaults to COD as before.
  const [paymentMethod, setPaymentMethod] = useState(isBuyNow ? "prepaid" : "cod");
  const [couponCode, setCouponCode] = useState("");
  const [couponResult, setCouponResult] = useState(null);
  const settings = useSettings();
  const [placing, setPlacing] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  // In "Buy Now" mode we checkout a single stashed item and never touch the
  // shared persistent cart (see CartContext.js for why).
  const items = isBuyNow ? (loaded ? [getBuyNowItem()].filter(Boolean) : []) : cartItems;
  const hasDigitalItem = items.some((i) => i.productType === "digital");
  const isFullyDigital = items.length > 0 && items.every((i) => i.productType === "digital");
  const allPrepaidEligible = items.every((i) => i.prepaidDiscountEligible !== false);

  // IMPORTANT: every hook below must run on every render, before any early
  // `return` - conditionally skipping hook calls breaks React's rules and
  // causes hard-to-debug crashes.
  useEffect(() => {
    // Don't bounce back to /cart: right after a successful order the cart
    // becomes empty on purpose, and in Buy Now mode the shared cart was
    // never used in the first place.
    if (orderPlaced || isBuyNow) return;
    if (loaded && items.length === 0) router.replace("/cart");
  }, [loaded, items, router, isBuyNow]);

  useEffect(() => {
    // Cash on Delivery makes no sense for a downloadable product - force
    // prepaid whenever the cart contains any digital item.
    if (hasDigitalItem && paymentMethod !== "prepaid") setPaymentMethod("prepaid");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasDigitalItem]);

  // ---- Which payment methods may this cart use? -----------------------
  // Decided by the admin (Settings > Payment Methods + product checkboxes).
  // The server re-checks this when the order is placed.
  const [payOptions, setPayOptions] = useState(null); // null = still loading
  const productIdsKey = items.map((i) => i.productId).sort().join(",");

  useEffect(() => {
    if (!loaded || items.length === 0) return;
    let cancelled = false;
    fetch("/api/checkout/payment-options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId })) }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.methods) setPayOptions(data);
        else setPayOptions({ methods: { cod: !hasDigitalItem, prepaid: true, partial: false }, partial: null });
      })
      .catch(() => {
        if (!cancelled)
          setPayOptions({ methods: { cod: !hasDigitalItem, prepaid: true, partial: false }, partial: null });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productIdsKey, loaded]);

  // ---- Abandoned-checkout capture -------------------------------------
  // While the customer types, quietly save what they've entered so the admin
  // can follow up (Admin > Abandoned Checkouts) even if they never press
  // "Place Order". Must stay above the early returns below (hooks rule).
  const sessionIdRef = useRef("");
  const draftPayloadRef = useRef(null);
  const orderPlacedRef = useRef(false);

  // A brand-new id for every visit to the checkout page (never re-used from
  // localStorage), so each attempt is saved as its own record in the admin.
  const getSessionId = () => {
    if (sessionIdRef.current) return sessionIdRef.current;
    const sid =
      (typeof crypto !== "undefined" && crypto.randomUUID && crypto.randomUUID()) ||
      `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    sessionIdRef.current = sid;
    return sid;
  };

  const draftKey = JSON.stringify({
    address,
    gender,
    paymentMethod,
    couponCode: couponResult?.code || "",
    items: items.map((i) => [i.lineId || i.productId, i.qty]),
  });

  useEffect(() => {
    if (!loaded || items.length === 0 || orderPlacedRef.current || settings?.features?.trackAbandoned === false) return;
    const hasDetail = ["fullName", "businessName", "phone", "email", "address1", "address2", "landmark", "city", "pincode", "state"].some(
      (k) => address[k]?.trim()
    );
    if (!hasDetail) {
      draftPayloadRef.current = null;
      return;
    }
    const payload = {
      sessionId: getSessionId(),
      items: items.map((i) => ({ productId: i.productId, qty: i.qty, custom: (i.custom || []).map((c) => ({ key: c.key, label: c.label, display: c.display, priceAdd: c.priceAdd, priceMode: c.priceMode })) })),
      address,
      gender,
      paymentMethod,
      couponCode: couponResult?.code || "",
      buyNow: isBuyNow,
    };
    draftPayloadRef.current = payload;
    const timer = setTimeout(() => {
      if (orderPlacedRef.current) return;
      fetch("/api/checkout/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey, loaded]);

  // Customer closes the tab / switches app before the debounce fired:
  // flush the latest data right away.
  useEffect(() => {
    const flush = () => {
      const payload = draftPayloadRef.current;
      if (!payload || orderPlacedRef.current) return;
      try {
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        navigator.sendBeacon("/api/checkout/draft", blob);
      } catch {}
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  if (!loaded) return null;
  if (items.length === 0 && !orderPlaced) return null;

  const lines = items.map((item) => {
    const base = getUnitPriceForQty(
      { price: item.price, comboTiers: item.comboTiers, bulkTiers: item.bulkTiers },
      item.qty
    );
    const extra = customExtra(item.custom, item.qty);
    return { ...item, lineTotal: +(base.lineTotal + extra.total).toFixed(2) };
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const discount = couponResult?.discount || 0;
  const shippingFee = settings?.freeShipping || isFullyDigital ? 0 : settings?.shippingFee || 0;

  // Which methods can the customer pick right now?
  const partialPreview = payOptions?.partial
    ? calcPartialSplit({ subtotal, couponDiscount: discount, shippingFee }, payOptions.partial)
    : null;
  const availableMethods = {
    cod: !!payOptions?.methods?.cod,
    prepaid: !!payOptions?.methods?.prepaid,
    partial: !!payOptions?.methods?.partial && !!partialPreview?.valid,
  };
  // The method actually used: the customer's pick if it is allowed, else the
  // first allowed one (e.g. admin disabled COD, or a coupon made partial invalid).
  const method = !payOptions
    ? null
    : availableMethods[paymentMethod]
    ? paymentMethod
    : ["prepaid", "cod", "partial"].find((m) => availableMethods[m]) || null;

  const prepaidDiscount =
    method === "prepaid" && allPrepaidEligible ? settings?.prepaidDiscountAmount || 0 : 0;
  const partialDiscount = method === "partial" ? partialPreview?.discount || 0 : 0;
  const total = Math.max(0, subtotal - discount - prepaidDiscount - partialDiscount + shippingFee);
  const advanceNow = method === "partial" ? partialPreview?.advance || 0 : 0;
  const balanceOnDelivery = method === "partial" ? partialPreview?.balance || 0 : 0;

  const applyCoupon = async () => {
    if (!couponCode) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal }),
    });
    const data = await res.json();
    if (data.error) {
      toast.error(data.error);
      setCouponResult(null);
    } else {
      setCouponResult(data);
      toast.success(`Coupon applied: -₹${data.discount}`);
    }
  };

  const validateAddress = () => {
    // A fully-digital order (ebooks etc.) doesn't need a shipping address -
    // just a name, phone, and an email to deliver the download link to.
    const required = isFullyDigital
      ? ["fullName", "phone"]
      : ["fullName", "address1", "landmark", "city", "pincode", "state", "country", "phone"];
    for (const f of required) {
      if (!address[f]?.trim()) {
        toast.error("Sari required details bharein.");
        return false;
      }
    }
    if (!/^\d{10}$/.test(address.phone)) {
      toast.error("Phone number 10 digit ka hona chahiye.");
      return false;
    }
    if (hasDigitalItem && !address.email?.trim()) {
      toast.error("Digital product deliver karne ke liye email zaroori hai.");
      return false;
    }
    return true;
  };

  const finishOrder = (orderId) => {
    orderPlacedRef.current = true;
    draftPayloadRef.current = null;
    try {
      window.localStorage.removeItem(SESSION_KEY); // next checkout = fresh session
    } catch {}
    setOrderPlaced(true);
    if (isBuyNow) clearBuyNowItem();
    else clearCart();
    router.push(`/order-confirmation/${orderId}`);
  };

  const placeOrder = async () => {
    if (!method) {
      toast.error("Is order ke liye koi payment method available nahi hai.");
      return;
    }
    if (!validateAddress()) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, qty: i.qty, custom: (i.custom || []).map((c) => ({ key: c.key, value: c.type === "multiselect" ? String(c.value).split(", ") : c.value })) })),
          address: isFullyDigital ? { ...emptyAddress, ...address } : address,
          paymentMethod: method,
          couponCode: couponResult?.code || "",
          gender,
          draftId: getSessionId(),
        }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
        setPlacing(false);
        return;
      }

      if (method === "cod") {
        await fetch(`/api/orders/${data.orderId}/confirm-cod`, { method: "POST" });
        finishOrder(data.orderId);
      } else {
        await payWithRazorpay(data.orderId, data.payNow);
      }
    } catch (err) {
      toast.error("Kuch galat ho gaya, dobara try karein.");
      setPlacing(false);
    }
  };

  const payWithRazorpay = async (orderId, amount) => {
    const res = await fetch("/api/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const data = await res.json();
    if (data.error) {
      toast.error(data.error);
      setPlacing(false);
      return;
    }

    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: settings?.siteName || "Flexo Kart",
      order_id: data.razorpayOrderId,
      prefill: { name: address.fullName, contact: address.phone },
      theme: { color: "#0F3D3E" },
      handler: async (response) => {
        const verifyRes = await fetch("/api/razorpay/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, ...response }),
        });
        const verifyData = await verifyRes.json();
        if (verifyData.ok) {
          finishOrder(orderId);
        } else {
          toast.error(verifyData.error || "Payment verify nahi hua.");
        }
      },
      modal: {
        ondismiss: () => setPlacing(false),
      },
    });
    rzp.open();
  };

  const field = (name, labelKey, required = true, half = false) => (
    <div className={half ? "" : "col-span-2"}>
      <label className="text-sm text-gray-600">
        {t(labelKey)} {required && <span className="text-[var(--coral)]">*</span>}
      </label>
      <input
        value={address[name]}
        onChange={(e) => setAddress({ ...address, [name]: e.target.value })}
        className="w-full border border-[var(--line)] rounded-lg px-3 py-2 mt-1"
      />
    </div>
  );

  return (
    <div className="container-gs py-8 grid md:grid-cols-3 gap-8">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="md:col-span-2 flex flex-col gap-6">
        {isFullyDigital ? (
          <div>
            <h1 className="font-display text-2xl mb-4">Contact Details</h1>
            <p className="text-sm text-gray-500 mb-4">
              Ye ek digital (ebook) order hai — koi shipping address nahi chahiye. Download link
              aapke email par bhej diya jayega.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {field("fullName", "checkout.full_name")}
              {field("phone", "checkout.phone", true, true)}
              <div>
                <label className="text-sm text-gray-600">
                  Email <span className="text-[var(--coral)]">*</span>
                </label>
                <input
                  type="email"
                  value={address.email}
                  onChange={(e) => setAddress({ ...address, email: e.target.value })}
                  className="w-full border border-[var(--line)] rounded-lg px-3 py-2 mt-1"
                />
              </div>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="font-display text-2xl mb-4">{t("checkout.delivery_address")}</h1>
            <div className="grid grid-cols-2 gap-3">
              {field("fullName", "checkout.full_name")}
              <div>
                <label className="text-sm text-gray-600">Business / Company name (optional)</label>
                <input
                  value={address.businessName}
                  onChange={(e) => setAddress({ ...address, businessName: e.target.value })}
                  className="w-full border border-[var(--line)] rounded-lg px-3 py-2 mt-1"
                />
              </div>
              {field("address1", "checkout.address1")}
              <div className="col-span-2">
                <label className="text-sm text-gray-600">{t("checkout.address2")}</label>
                <input
                  value={address.address2}
                  onChange={(e) => setAddress({ ...address, address2: e.target.value })}
                  className="w-full border border-[var(--line)] rounded-lg px-3 py-2 mt-1"
                />
              </div>
              {field("landmark", "checkout.landmark")}
              {field("city", "checkout.city", true, true)}
              {field("pincode", "checkout.pincode", true, true)}
              {field("state", "checkout.state", true, true)}
              {field("country", "checkout.country", true, true)}
              {field("phone", "checkout.phone", true, true)}
              <div>
                <label className="text-sm text-gray-600">
                  Email {hasDigitalItem ? <span className="text-[var(--coral)]">*</span> : "(optional — order updates ke liye)"}
                </label>
                <input
                  type="email"
                  value={address.email}
                  onChange={(e) => setAddress({ ...address, email: e.target.value })}
                  className="w-full border border-[var(--line)] rounded-lg px-3 py-2 mt-1"
                />
              </div>
              <div>
                <label className="text-sm text-gray-600">Gender (optional)</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full border border-[var(--line)] rounded-lg px-3 py-2 mt-1"
                >
                  <option value="">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div>
          <h2 className="font-semibold mb-3">{t("checkout.payment_method")}</h2>
          <div className="flex flex-col gap-3">
            {!payOptions && <p className="text-sm text-gray-400">Payment options load ho rahe hain...</p>}

            {availableMethods.cod && (
              <label
                className={`flex items-center justify-between border rounded-xl px-4 py-3 cursor-pointer ${
                  method === "cod" ? "border-[var(--pine)] bg-[var(--pine)]/5" : "border-[var(--line)]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input type="radio" checked={method === "cod"} onChange={() => setPaymentMethod("cod")} />
                  <span>{t("checkout.cod")}</span>
                </div>
                <span className="text-sm text-gray-500">Same price</span>
              </label>
            )}

            {availableMethods.prepaid && (
              <label
                className={`flex items-center justify-between border rounded-xl px-4 py-3 cursor-pointer ${
                  method === "prepaid" ? "border-[var(--pine)] bg-[var(--pine)]/5" : "border-[var(--line)]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input type="radio" checked={method === "prepaid"} onChange={() => setPaymentMethod("prepaid")} />
                  <span>{t("checkout.prepaid")}</span>
                </div>
                {allPrepaidEligible && settings?.prepaidDiscountAmount > 0 && (
                  <span className="text-sm text-[var(--success)] font-medium">
                    Save ₹{settings.prepaidDiscountAmount}
                  </span>
                )}
              </label>
            )}

            {availableMethods.partial && (
              <label
                className={`flex items-center justify-between gap-3 border rounded-xl px-4 py-3 cursor-pointer ${
                  method === "partial" ? "border-[var(--pine)] bg-[var(--pine)]/5" : "border-[var(--line)]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input type="radio" checked={method === "partial"} onChange={() => setPaymentMethod("partial")} />
                  <div>
                    <span>Partial Payment (Advance + COD)</span>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Abhi ₹{partialPreview.advance} online, baaki ₹{partialPreview.balance} delivery par cash
                    </p>
                  </div>
                </div>
                {partialPreview.discount > 0 && (
                  <span className="text-sm text-[var(--success)] font-medium whitespace-nowrap">
                    Save ₹{partialPreview.discount}
                  </span>
                )}
              </label>
            )}

            {payOptions && !method && (
              <p className="text-sm text-red-500">
                Is order ke liye abhi koi payment method available nahi hai. Kripya support se sampark karein.
              </p>
            )}
            {hasDigitalItem && (
              <p className="text-xs text-gray-400">
                Digital products ke liye Cash on Delivery / Partial Payment available nahi hai.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="border border-[var(--line)] rounded-xl p-5 h-fit flex flex-col gap-4">
        <h2 className="font-semibold">{t("cart.order_summary")}</h2>

        <div className="flex flex-col gap-3 pb-3 border-b border-[var(--line)]">
          {lines.map((l) => (
            <div key={l.lineId || l.productId} className="flex gap-3 text-sm">
              {l.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium line-clamp-1">{l.title}</p>
                <p className="text-xs text-[var(--muted)]">{l.qty} {l.unitLabel || "pcs"}</p>
                {(l.custom || []).map((c) => (
                  <p key={c.key} className="text-[11px] text-[var(--pine)] leading-snug">{c.label}: {c.type === "image" ? "file attached" : c.display}</p>
                ))}
              </div>
              <span className="font-semibold">₹{l.lineTotal}</span>
            </div>
          ))}
        </div>

        {settings?.showCouponField && (
          <div className="flex gap-2">
            <input
              placeholder={t("checkout.coupon_placeholder")}
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="flex-1 border border-[var(--line)] rounded-lg px-3 py-2 text-sm"
            />
            <button onClick={applyCoupon} className="bg-[var(--pine)] text-white px-4 rounded-lg text-sm">
              {t("checkout.apply")}
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><span>{t("cart.subtotal")}</span><span>₹{subtotal}</span></div>
          {discount > 0 && (
            <div className="flex justify-between text-[var(--success)]">
              <span>Coupon Discount</span><span>-₹{discount}</span>
            </div>
          )}
          {prepaidDiscount > 0 && (
            <div className="flex justify-between text-[var(--success)]">
              <span>Prepaid Discount</span><span>-₹{prepaidDiscount}</span>
            </div>
          )}
          {partialDiscount > 0 && (
            <div className="flex justify-between text-[var(--success)]">
              <span>Partial Payment Discount</span><span>-₹{partialDiscount}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{shippingFee === 0 ? t("checkout.free") : `₹${shippingFee}`}</span>
          </div>
          <div className="flex justify-between font-semibold text-base pt-2 border-t border-[var(--line)]">
            <span>{t("checkout.total")}</span><span>₹{total}</span>
          </div>
          {method === "partial" && (
            <div className="flex flex-col gap-1 bg-[var(--pine)]/5 rounded-lg p-3">
              <div className="flex justify-between font-medium">
                <span>Abhi pay karein (advance)</span><span>₹{advanceNow}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery par cash</span><span>₹{balanceOnDelivery}</span>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={placeOrder}
          disabled={placing || !method}
          className="w-full bg-[var(--coral)] text-white py-3 rounded-full font-semibold disabled:opacity-60"
        >
          {placing
            ? "..."
            : method === "cod"
            ? t("checkout.place_order")
            : method === "partial"
            ? `Pay ₹${advanceNow} & Place Order`
            : t("checkout.pay_and_place_order")}
        </button>
      </div>
    </div>
  );
}
