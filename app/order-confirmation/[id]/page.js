import Link from "next/link";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import { CheckCircle2, Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({ params }) {
  const { id } = await params;
  await connectDB();
  const order = await Order.findById(id).lean();

  if (!order) {
    return <div className="container-gs py-20 text-center">Order nahi mila.</div>;
  }

  const isPaidOrConfirmed = ["confirmed", "shipped", "delivered"].includes(order.status);
  // Never show the actual download link until the order is confirmed/paid -
  // otherwise someone could start checkout, grab the order id before paying,
  // and get the file for free.
  const digitalItems = isPaidOrConfirmed
    ? order.items.filter((i) => i.productType === "digital" && i.digitalFileUrl)
    : [];
  const hasUnpaidDigitalItems =
    !isPaidOrConfirmed && order.items.some((i) => i.productType === "digital");

  return (
    <div className="container-gs py-16 max-w-lg mx-auto text-center">
      <CheckCircle2 className="mx-auto text-[var(--success)] mb-4" size={56} />
      <h1 className="font-display text-3xl mb-2">Order Confirm Ho Gaya!</h1>
      <p className="text-gray-600 mb-6">
        Order Number: <strong>{order.orderNumber}</strong>
      </p>
      <div className="border border-[var(--line)] rounded-xl p-5 text-left mb-6">
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between text-sm py-1">
            <span>
              {item.title} x{item.qty}{item.unitLabel && item.unitLabel !== "pcs" ? ` ${item.unitLabel}` : ""}
              {item.productType === "digital" && (
                <span className="ml-2 text-xs bg-[var(--marigold)]/20 text-[var(--pine-dark)] px-2 py-0.5 rounded-full">
                  Digital
                </span>
              )}
            </span>
            <span>₹{item.price * item.qty + (item.flatAdd || 0)}</span>
          </div>
        ))}
        {order.items.some((i) => i.custom?.length) && (
          <div className="mt-3 pt-3 border-t border-[var(--line)] text-xs text-[var(--muted)] flex flex-col gap-1">
            <p className="font-semibold text-[var(--ink)]">🎨 Aapki customization</p>
            {order.items.filter((i) => i.custom?.length).map((it, i) => (
              <div key={i}><strong className="text-[var(--ink)]">{it.title}:</strong> {it.custom.map((c) => `${c.label}: ${c.type === "image" ? "file attached" : c.display}`).join(" · ")}</div>
            ))}
          </div>
        )}
        <div className="flex justify-between font-semibold pt-2 mt-2 border-t border-[var(--line)]">
          <span>Total</span>
          <span>₹{order.total}</span>
        </div>
        {order.paymentMethod === "partial" && (
          <div className="mt-3 pt-3 border-t border-[var(--line)] text-sm flex flex-col gap-1">
            <div className="flex justify-between">
              <span>Advance paid (online)</span>
              <span>₹{order.advanceAmount}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Delivery par cash dena hai</span>
              <span>₹{order.balanceAmount}</span>
            </div>
          </div>
        )}
      </div>

      {hasUnpaidDigitalItems && (
        <div className="border border-amber-300 bg-amber-50 rounded-xl p-5 text-sm text-amber-700 mb-6">
          Payment abhi process ho raha hai — download link payment confirm hote hi yahan aur aapke
          email par bhej diya jayega.
        </div>
      )}

      {digitalItems.length > 0 && (
        <div className="border border-[var(--marigold)]/40 bg-[var(--marigold)]/10 rounded-xl p-5 text-left mb-6">
          <h3 className="font-semibold mb-3">📥 Your Downloads</h3>
          <div className="flex flex-col gap-2">
            {digitalItems.map((item, i) => (
              <a
                key={i}
                href={item.digitalFileUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between bg-[var(--card)] rounded-lg px-4 py-2.5 text-sm border border-[var(--line)] hover:border-[var(--pine)]"
              >
                <span>{item.title}</span>
                <Download size={16} className="text-[var(--pine)]" />
              </a>
            ))}
          </div>
          {order.address?.email && (
            <p className="text-xs text-gray-500 mt-2">
              Ye links {order.address.email} par bhi email kar diye gaye hain.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <a
          href={`/api/orders/${order._id}/invoice`}
          className="border-2 border-[var(--pine)] text-[var(--pine)] px-6 py-3 rounded-full font-medium"
        >
          Download Invoice
        </a>
        <Link href="/track-order" className="bg-[var(--pine)] text-white px-6 py-3 rounded-full font-medium">
          Track Order
        </Link>
      </div>
      <Link href="/category/all" className="block mt-6 text-sm text-gray-500 hover:underline">
        Continue Shopping
      </Link>
    </div>
  );
}
