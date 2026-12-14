"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function MyOrdersPage() {
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    fetch("/api/orders").then((r) => r.json()).then((d) => setOrders(d.orders || []));
  }, []);

  if (orders === null) return <div className="container-gs py-12">Loading...</div>;

  if (orders.length === 0) {
    return (
      <div className="container-gs py-16 text-center">
        <h1 className="font-display text-2xl mb-3">Koi order nahi mila</h1>
        <p className="text-gray-500 mb-4">Login karein ya guest order track karne ke liye Track Order use karein.</p>
        <Link href="/track-order" className="text-[var(--pine)] underline">Track Order</Link>
      </div>
    );
  }

  return (
    <div className="container-gs py-10 max-w-2xl mx-auto">
      <h1 className="font-display text-2xl mb-6">My Orders</h1>
      <div className="flex flex-col gap-4">
        {orders.map((o) => (
          <div key={o._id} className="border border-[var(--line)] rounded-xl p-4">
            <div className="flex justify-between mb-2">
              <span className="font-medium">{o.orderNumber}</span>
              <span className="text-sm capitalize text-[var(--pine)]">{o.status}</span>
            </div>
            <p className="text-sm text-gray-500 mb-2">{new Date(o.createdAt).toLocaleDateString("en-IN")}</p>
            <div className="text-sm">
              {o.items.map((item, i) => (
                <div key={i} className="flex justify-between py-0.5">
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
            {o.status === "confirmed" || o.status === "shipped" || o.status === "delivered" ? (
              <div className="flex flex-col gap-1 mt-2">
                {o.items
                  .filter((item) => item.productType === "digital" && item.digitalFileUrl)
                  .map((item, i) => (
                    <a
                      key={i}
                      href={item.digitalFileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[var(--pine)] underline"
                    >
                      📥 Download: {item.title}
                    </a>
                  ))}
              </div>
            ) : null}
            <div className="flex justify-between font-semibold pt-2 mt-2 border-t border-[var(--line)]">
              <span>Total</span><span>₹{o.total}</span>
            </div>
            <a href={`/api/orders/${o._id}/invoice`} className="text-xs text-[var(--pine)] underline mt-2 inline-block">
              Download Invoice
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
