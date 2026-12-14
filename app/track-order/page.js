"use client";

import { useState } from "react";
import toast from "react-hot-toast";

const STAGES = ["confirmed", "shipped", "delivered"];
const STAGE_LABEL = { confirmed: "Order Confirmed", shipped: "Shipped", delivered: "Delivered" };

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const track = async (e) => {
    e.preventDefault();
    setLoading(true);
    setOrder(null);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else setOrder(data.order);
    } finally {
      setLoading(false);
    }
  };

  const currentStageIndex = order ? STAGES.indexOf(order.status) : -1;

  return (
    <div className="container-gs py-12 max-w-xl mx-auto">
      <h1 className="font-display text-2xl mb-6">Track Your Order</h1>
      <form onSubmit={track} className="flex flex-col gap-3 mb-8">
        <input
          required
          placeholder="Order Number (e.g. GS12345678)"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          className="border border-[var(--line)] rounded-lg px-3 py-2"
        />
        <input
          required
          placeholder="Phone Number used while ordering"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="border border-[var(--line)] rounded-lg px-3 py-2"
        />
        <button disabled={loading} className="bg-[var(--pine)] text-white py-3 rounded-full font-medium">
          {loading ? "Dhundh rahe hain..." : "Track Order"}
        </button>
      </form>

      {order && (
        <div className="border border-[var(--line)] rounded-xl p-5">
          <p className="text-sm text-gray-500 mb-1">Order Number</p>
          <p className="font-semibold mb-4">{order.orderNumber}</p>

          {order.status === "cancelled" ? (
            <p className="text-[var(--coral)] font-medium">Ye order cancel ho chuka hai.</p>
          ) : order.status === "pending_payment" ? (
            <p className="text-amber-600 font-medium">
              Aapka order abhi confirm nahi hua hai. Agar aapne payment kiya tha to hamse contact karein.
            </p>
          ) : (
            <div className="flex justify-between items-center mb-4">
              {STAGES.map((s, i) => (
                <div key={s} className="flex-1 flex flex-col items-center text-center">
                  <div
                    className={`w-6 h-6 rounded-full mb-1 ${
                      i <= currentStageIndex ? "bg-[var(--success)]" : "bg-gray-200"
                    }`}
                  />
                  <span className="text-xs">{STAGE_LABEL[s]}</span>
                </div>
              ))}
            </div>
          )}

          {order.shiprocket?.trackingUrl && (
            <a
              href={order.shiprocket.trackingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--pine)] text-sm underline"
            >
              Courier tracking (Shiprocket) dekhein
            </a>
          )}

          <div className="mt-4 pt-4 border-t border-[var(--line)] text-sm">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between py-1">
                <span>
                  {item.title} x{item.qty}
                  {item.productType === "digital" && (
                    <span className="ml-2 text-xs bg-[var(--marigold)]/20 text-[var(--pine-dark)] px-2 py-0.5 rounded-full">
                      Digital
                    </span>
                  )}
                </span>
                <span>₹{item.price * item.qty}</span>
              </div>
            ))}
          </div>

          {order.items.some((item) => item.productType === "digital" && item.digitalFileUrl) &&
            ["confirmed", "shipped", "delivered"].includes(order.status) && (
              <div className="mt-4 pt-4 border-t border-[var(--line)]">
                <p className="text-sm font-medium mb-2">📥 Your Downloads</p>
                <div className="flex flex-col gap-2">
                  {order.items
                    .filter((item) => item.productType === "digital" && item.digitalFileUrl)
                    .map((item, i) => (
                      <a
                        key={i}
                        href={item.digitalFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-[var(--pine)] underline"
                      >
                        {item.title}
                      </a>
                    ))}
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
