"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";
import { MessageCircle } from "lucide-react";

const STATUS = ["new", "contacted", "quoted", "won", "lost"];

export default function AdminQuotes() {
  const [quotes, setQuotes] = useState(null);
  const [cfg, setCfg] = useState({ tpl: "", site: "Flexo Kart", wa: true });
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => d.settings && setCfg({ tpl: d.settings.quoteWhatsappTemplate || "", site: d.settings.siteName || "Flexo Kart", wa: d.settings.features?.quoteWhatsapp !== false }));
  }, []);
  const waLink = (q) => {
    let phone = String(q.phone || "").replace(/\D/g, "");
    if (phone.length === 10) phone = "91" + phone;
    const msg = cfg.tpl
      .replace("{name}", q.name || "")
      .replace("{site}", cfg.site)
      .replace("{product}", q.productTitle || "your enquiry")
      .replace("{qty}", q.qty || "-")
      .replace("{price}", q.quotedPrice || "(to be confirmed)")
      .replace("{note}", "");
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };
  const load = () => fetch("/api/admin/quotes").then((r) => r.json()).then((d) => setQuotes(d.quotes || []));
  useEffect(() => { load(); }, []);

  const patch = async (id, body) => {
    await fetch(`/api/admin/quotes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setQuotes((q) => q.map((x) => (x._id === id ? { ...x, ...body } : x)));
  };
  const del = async (id) => {
    if (!confirm("Ye quote delete karein?")) return;
    await fetch(`/api/admin/quotes/${id}`, { method: "DELETE" });
    toast.success("Delete ho gaya");
    load();
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Quote Requests ({quotes?.length ?? 0})</h1>
      {!quotes && <p>Loading...</p>}
      <div className="flex flex-col gap-3">
        {quotes?.map((q) => (
          <div key={q._id} className="bg-white border border-[#DDE2D8] rounded-xl p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-semibold">{q.name} {q.businessName && <span className="text-gray-500 font-normal">· {q.businessName}</span>}</p>
                <p className="text-sm text-gray-600">
                  <a className="underline" href={`tel:${q.phone}`}>{q.phone}</a>
                  {q.email && <> · {q.email}</>}{q.city && <> · {q.city}</>}
                </p>
              </div>
              <select value={q.status} onChange={(e) => patch(q._id, { status: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm h-fit">
                {STATUS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <p className="text-sm mt-2">
              {q.productTitle ? <strong>{q.productTitle}</strong> : "General enquiry"}{q.qty ? ` × ${q.qty}` : ""}
            </p>
            {q.message && <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{q.message}</p>}
            <div className="grid md:grid-cols-2 gap-2 mt-3">
              <input defaultValue={q.quotedPrice} placeholder="Quoted price (e.g. ₹90/pc)" onBlur={(e) => patch(q._id, { quotedPrice: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
              <input defaultValue={q.adminNote} placeholder="Internal note" onBlur={(e) => patch(q._id, { adminNote: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-xs text-gray-400">{new Date(q.createdAt).toLocaleString("en-IN")}</span>
              {cfg.wa && (
                <a href={waLink(q)} target="_blank" rel="noreferrer" onClick={() => q.status === "new" && patch(q._id, { status: "contacted" })} className="flex items-center gap-1 text-xs bg-[#1F8A5F] text-white rounded-full px-3 py-1.5">
                  <MessageCircle size={13} /> Send on WhatsApp
                </a>
              )}
              <button onClick={() => del(q._id)} className="text-xs text-[#E8583F]">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
