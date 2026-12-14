"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { Phone, MessageCircle, Trash2, RefreshCw } from "lucide-react";

const FOLLOW_UP = [
  { value: "new", label: "Naya (call baki)" },
  { value: "called", label: "Call kiya" },
  { value: "no_answer", label: "Phone nahi utha" },
  { value: "will_order", label: "Order karega" },
  { value: "not_interested", label: "Interested nahi" },
];

function timeAgo(date) {
  const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return "abhi abhi";
  if (mins < 60) return `${mins} min pehle`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ghante pehle`;
  return `${Math.floor(hrs / 24)} din pehle`;
}

function cleanPhone(phone = "") {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export default function AbandonedCheckoutsPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onlyWithPhone, setOnlyWithPhone] = useState(true);
  const [notes, setNotes] = useState({});
  const router = useRouter();

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/abandoned");
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setEntries(data.entries || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
    // Silent background refresh every 30s (list only - the page never reloads).
    // Skipped while the admin is typing a note / using a dropdown, or the tab
    // is hidden, so nothing shifts under their cursor.
    const t = setInterval(() => {
      if (document.hidden) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      load();
    }, 30000);
    return () => clearInterval(t);
  }, [load]);

  const update = async (entry, patch) => {
    setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, ...patch } : e)));
    await fetch("/api/admin/abandoned", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: entry.id, ...patch }),
    });
  };

  const remove = async (entry) => {
    if (!confirm("Is entry ko list se hata dein?")) return;
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
    await fetch(`/api/admin/abandoned?id=${entry.id}&source=${entry.source}`, { method: "DELETE" });
  };

  const shown = entries.filter((e) => !onlyWithPhone || cleanPhone(e.phone).length >= 10);

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h1 className="font-display text-2xl">Abandoned Checkouts ({shown.length})</h1>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={onlyWithPhone} onChange={(e) => setOnlyWithPhone(e.target.checked)} />
            Sirf poore phone number wale
          </label>
          <button onClick={load} className="flex items-center gap-1 border border-[#DDE2D8] rounded-full px-3 py-1.5 bg-white">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>
      <p className="text-gray-500 text-sm mb-6">
        Jis customer ne checkout page par kuch bhi detail bhari lekin order complete nahi kiya, wo yahan apne aap aa jata
        hai (type karte hi save hota hai). Order complete hote hi entry yahan se hat jati hai.
      </p>

      <div className="flex flex-col gap-3">
        {shown.map((o) => {
          const phone = cleanPhone(o.phone);
          const hasPhone = phone.length >= 10;
          const addressLine = [o.address1, o.address2, o.landmark, o.city, o.state, o.pincode].filter(Boolean).join(", ");
          return (
            <div key={`${o.source}-${o.id}`} className="bg-white border border-[#DDE2D8] rounded-xl p-4 flex flex-wrap justify-between gap-4">
              <div className="min-w-[220px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{o.name || "(naam nahi diya)"}</p>
                  {o.active && (
                    <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Abhi checkout page par</span>
                  )}
                  {o.stage === "payment_started" && (
                    <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">Payment step tak pahuncha</span>
                  )}
                </div>
                <p className="text-sm text-gray-600 flex items-center gap-1 mt-0.5">
                  <Phone size={14} /> {o.phone || <span className="text-gray-400">phone nahi diya</span>}
                  {o.phone && !hasPhone && <span className="text-xs text-orange-500">(adhoora number)</span>}
                </p>
                {o.email && <p className="text-xs text-gray-500 mt-0.5">{o.email}</p>}
                {addressLine && <p className="text-xs text-gray-500 mt-1">{addressLine}</p>}
                <p className="text-xs text-gray-400 mt-1">Last activity: {timeAgo(o.lastActivityAt)} ({new Date(o.lastActivityAt).toLocaleString("en-IN")})</p>
              </div>

              <div className="min-w-[200px]">
                <p className="font-semibold mb-1">
                  ₹{o.total}
                  {o.paymentMethod ? ` (${o.paymentMethod.toUpperCase()})` : ""}
                </p>
                <div className="text-xs text-gray-500">
                  {o.items.map((item, i) => (
                    <div key={i}>{item.title} x{item.qty}{item.unitLabel && item.unitLabel !== "pcs" ? ` ${item.unitLabel}` : ""}{item.custom && <span className="block text-xs text-gray-500">🎨 {item.custom}</span>}</div>
                  ))}
                </div>
              </div>

              <div className="w-full md:w-64 flex flex-col gap-2">
                <div className="flex gap-2">
                  {hasPhone ? (
                    <>
                      <a href={`tel:${phone}`} className="flex items-center gap-1 text-xs bg-[#0F3D3E] text-white px-3 py-1.5 rounded-full">
                        <Phone size={12} /> Call Now
                      </a>
                      <a
                        href={`https://wa.me/91${phone}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-xs bg-[#25D366] text-white px-3 py-1.5 rounded-full"
                      >
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">Call nahi kar sakte (number poora nahi)</span>
                  )}
                  <button onClick={() => remove(o)} title="Hatao" className="ml-auto text-gray-400 hover:text-red-500">
                    <Trash2 size={16} />
                  </button>
                </div>

                {o.source === "draft" && (
                  <>
                    <select
                      value={o.followUpStatus}
                      onChange={(e) => update(o, { followUpStatus: e.target.value })}
                      className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-xs"
                    >
                      {FOLLOW_UP.map((f) => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                    <input
                      placeholder="Note likho (e.g. kal 5 baje call karna)"
                      value={notes[o.id] ?? o.adminNote ?? ""}
                      onChange={(e) => setNotes({ ...notes, [o.id]: e.target.value })}
                      onBlur={() => notes[o.id] !== undefined && notes[o.id] !== o.adminNote && update(o, { adminNote: notes[o.id] })}
                      className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-xs"
                    />
                  </>
                )}
              </div>
            </div>
          );
        })}
        {!loading && shown.length === 0 && (
          <p className="text-center text-gray-400 py-10">Koi abandoned checkout nahi hai. 🎉</p>
        )}
      </div>
    </AdminShell>
  );
}
