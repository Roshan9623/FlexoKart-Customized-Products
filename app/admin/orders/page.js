"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { ChevronDown, Download } from "lucide-react";

const STATUSES = ["confirmed", "shipped", "delivered", "cancelled"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const router = useRouter();

  const load = async (status = "") => {
    const res = await fetch(`/api/admin/orders${status ? `?status=${status}` : ""}`);
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setOrders(data.orders || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateOrder = async (id, patch) => {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (data.order) {
      toast.success("Order update ho gaya.");
      load(filter);
    }
  };

  const exportAll = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/orders/export");
      if (!res.ok) {
        toast.error("Export fail ho gaya.");
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `orders-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-2xl">Orders</h1>
        <button
          onClick={exportAll}
          disabled={exporting}
          className="flex items-center gap-2 bg-[#0F3D3E] text-white px-4 py-2 rounded-full text-sm"
        >
          <Download size={16} /> {exporting ? "Exporting..." : "Export All Orders (Excel)"}
        </button>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {["", ...STATUSES].map((s) => (
          <button
            key={s || "all"}
            onClick={() => {
              setFilter(s);
              load(s);
            }}
            className={`px-4 py-1.5 rounded-full text-sm border ${
              filter === s ? "bg-[#0F3D3E] text-white border-[#0F3D3E]" : "border-[#DDE2D8] bg-white"
            }`}
          >
            {s || "All"}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {orders.map((o) => {
          const isOpen = expandedId === o._id;
          return (
            <div key={o._id} className="bg-white border border-[#DDE2D8] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : o._id)}
                className="w-full text-left p-4 cursor-pointer hover:bg-[#F5F6F1] transition-colors"
              >
                <div className="flex flex-wrap justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold flex items-center gap-2">
                      {o.orderNumber}
                      <ChevronDown size={16} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </p>
                    <p className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleString("en-IN")}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">₹{o.total}</p>
                    <p className="text-xs uppercase text-gray-500">{o.paymentMethod} · {o.paymentStatus}</p>
                    {o.paymentMethod === "partial" && (
                      <p className="text-xs font-medium text-orange-600">
                        {o.paymentStatus === "paid"
                          ? "Balance mil gaya ✓"
                          : `Delivery par ₹${o.balanceAmount} collect karna hai`}
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  {o.address?.fullName} · {o.address?.phone} · {o.address?.city || "Digital order"}
                  {o.address?.state ? `, ${o.address.state}` : ""}
                </p>
                <div className="text-sm">
                  {o.items.map((item, i) => (
                    <span key={i} className="inline-block mr-3 text-gray-600">
                      {item.title} x{item.qty}{item.unitLabel && item.unitLabel !== "pcs" ? ` ${item.unitLabel}` : ""}{item.custom?.length ? " 🎨" : ""}
                      {item.productType === "digital" && " (Digital)"}
                    </span>
                  ))}
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 border-t border-[#EEF0EA] pt-4" onClick={(e) => e.stopPropagation()}>
                  {o.items.some((i) => i.custom?.length) && (
                    <div className="mb-4 rounded-xl border border-[#F2A93B]/50 bg-[#FFF8EA] p-3 text-sm">
                      <p className="font-semibold mb-2">🎨 Customization details (production ke liye)</p>
                      {o.items.filter((i) => i.custom?.length).map((it, ii) => (
                        <div key={ii} className="mb-2 last:mb-0">
                          <p className="font-medium">{it.title} — {it.qty} {it.unitLabel || "pcs"}</p>
                          <ul className="ml-4 list-disc text-gray-700">
                            {it.custom.map((c) => (
                              <li key={c.key}>
                                <strong>{c.label}:</strong>{" "}
                                {c.type === "image" ? (
                                  <a href={c.value} target="_blank" rel="noreferrer" className="underline text-[#0F3D3E]">file kholein / download</a>
                                ) : c.display}
                                {c.priceAdd > 0 && <span className="text-gray-400"> (+₹{c.priceAdd}{c.priceMode === "flat" ? " once" : "/unit"})</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Customer</p>
                      <p>{o.address?.fullName}</p>
                      <p>{o.address?.phone}</p>
                      {o.address?.email && <p>{o.address.email}</p>}
                      {o.gender && o.gender !== "unspecified" && <p className="capitalize">{o.gender}</p>}
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Shipping Address</p>
                      {o.address?.address1 ? (
                        <>
                          <p>{o.address.address1}{o.address.address2 ? `, ${o.address.address2}` : ""}</p>
                          <p>{o.address.landmark}</p>
                          <p>{o.address.city}, {o.address.state} - {o.address.pincode}</p>
                          <p>{o.address.country}</p>
                        </>
                      ) : (
                        <p className="text-gray-400">Digital order — no shipping needed</p>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 text-sm">
                    <p className="text-gray-400 text-xs mb-1">Order Breakdown</p>
                    <div className="flex justify-between max-w-xs"><span>Subtotal</span><span>₹{o.subtotal}</span></div>
                    {o.discount > 0 && (
                      <div className="flex justify-between max-w-xs">
                        <span>Coupon ({o.couponCode})</span><span>-₹{o.discount}</span>
                      </div>
                    )}
                    {o.prepaidDiscount > 0 && (
                      <div className="flex justify-between max-w-xs"><span>Prepaid Discount</span><span>-₹{o.prepaidDiscount}</span></div>
                    )}
                    {o.partialDiscount > 0 && (
                      <div className="flex justify-between max-w-xs"><span>Partial Payment Discount</span><span>-₹{o.partialDiscount}</span></div>
                    )}
                    <div className="flex justify-between max-w-xs"><span>Shipping</span><span>₹{o.shippingFee || 0}</span></div>
                    <div className="flex justify-between max-w-xs font-semibold"><span>Total</span><span>₹{o.total}</span></div>
                    {o.paymentMethod === "partial" && (
                      <div className="mt-2 max-w-xs rounded-lg bg-orange-50 border border-orange-200 p-2">
                        <div className="flex justify-between"><span>Advance (online) mila</span><span>₹{o.advanceAmount}</span></div>
                        <div className="flex justify-between font-semibold"><span>Delivery par cash</span><span>₹{o.balanceAmount}</span></div>
                        {o.paymentStatus !== "paid" && (
                          <button
                            onClick={() => updateOrder(o._id, { paymentStatus: "paid" })}
                            className="mt-2 text-xs bg-[#0F3D3E] text-white px-3 py-1 rounded-full"
                          >
                            Balance mil gaya (Paid mark karo)
                          </button>
                        )}
                      </div>
                    )}
                    {o.razorpayPaymentId && (
                      <p className="text-xs text-gray-400 mt-1">Razorpay Payment ID: {o.razorpayPaymentId}</p>
                    )}
                    {o.estimatedDeliveryDate && (
                      <p className="text-xs text-gray-400 mt-1">
                        Estimated Delivery: {new Date(o.estimatedDeliveryDate).toLocaleDateString("en-IN")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrder(o._id, { status: e.target.value })}
                      className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input
                      placeholder="Shiprocket AWB code"
                      defaultValue={o.shiprocket?.awbCode}
                      onBlur={(e) => updateOrder(o._id, { shiprocket: { ...o.shiprocket, awbCode: e.target.value } })}
                      className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm"
                    />
                    <input
                      placeholder="Tracking URL"
                      defaultValue={o.shiprocket?.trackingUrl}
                      onBlur={(e) => updateOrder(o._id, { shiprocket: { ...o.shiprocket, trackingUrl: e.target.value } })}
                      className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm flex-1 min-w-[160px]"
                    />
                    <a href={`/api/orders/${o._id}/invoice`} className="text-xs text-[#0F3D3E] underline">Invoice</a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {orders.length === 0 && <p className="text-center text-gray-400 py-10">Koi order nahi mila.</p>}
      </div>
    </AdminShell>
  );
}
