"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from "recharts";
import { Download } from "lucide-react";

const iso = (d) => d.toISOString().slice(0, 10);
const PRESETS = [["7 din", 7], ["30 din", 30], ["90 din", 90], ["1 saal", 365]];

function csv(name, rows) {
  if (!rows?.length) return;
  const keys = Object.keys(rows[0]);
  const body = [keys.join(","), ...rows.map((r) => keys.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + body], { type: "text/csv" }));
  a.download = `${name}.csv`;
  a.click();
}

export default function ReportsPage() {
  const [to, setTo] = useState(iso(new Date()));
  const [from, setFrom] = useState(iso(new Date(Date.now() - 30 * 86400000)));
  const [d, setD] = useState(null);
  const load = () => fetch(`/api/admin/reports?from=${from}&to=${to}`).then((r) => r.json()).then(setD);
  useEffect(() => { load(); }, [from, to]); // eslint-disable-line

  const preset = (n) => { setTo(iso(new Date())); setFrom(iso(new Date(Date.now() - n * 86400000))); };
  const T = d?.totals;
  const Card = ({ l, v, sub }) => (
    <div className="bg-white border border-[#DDE2D8] rounded-xl p-4"><p className="text-xs text-gray-500">{l}</p><p className="text-xl font-semibold">{v}</p>{sub && <p className="text-xs text-gray-400">{sub}</p>}</div>
  );

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <h1 className="font-display text-2xl mr-auto">Sales Reports</h1>
        {PRESETS.map(([l, n]) => <button key={l} onClick={() => preset(n)} className="text-xs border border-[#DDE2D8] bg-white rounded-full px-3 py-1.5">{l}</button>)}
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm bg-white" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm bg-white" />
      </div>
      {!d && <p>Loading...</p>}
      {T && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <Card l="Revenue" v={`₹${T.revenue}`} sub={`${T.orders} orders`} />
            <Card l="Avg order value" v={`₹${T.aov}`} sub={`${T.units} units`} />
            <Card l="Discounts given" v={`₹${T.discounts}`} />
            <Card l="Est. profit" v={T.hasCostData ? `₹${T.estProfit}` : "—"} sub={T.hasCostData ? "revenue - cost" : "Products me Cost price daalo"} />
            <Card l="New customers" v={T.newCustomers} />
            <Card l="Quotes (new/won)" v={`${d.quotes.new || 0} / ${d.quotes.won || 0}`} sub={`${Object.values(d.quotes).reduce((a, b) => a + b, 0)} total`} />
            <Card l="Payment mix" v={Object.entries(d.byPayment).map(([k, v]) => `${k}:${v}`).join(" ") || "—"} />
          </div>

          <div className="bg-white border border-[#DDE2D8] rounded-xl p-4 mb-5">
            <h2 className="font-semibold mb-2">Daily revenue</h2>
            <div style={{ height: 260 }}>
              <ResponsiveContainer>
                <LineChart data={d.series}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="revenue" stroke="#0F3D3E" strokeWidth={2} dot={false} /></LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="bg-white border border-[#DDE2D8] rounded-xl p-4">
              <div className="flex justify-between mb-2"><h2 className="font-semibold">Top products</h2><button onClick={() => csv("top-products", d.topProducts)} className="text-xs flex items-center gap-1"><Download size={12} /> CSV</button></div>
              <table className="w-full text-sm"><tbody>{d.topProducts.map((p) => <tr key={p.title} className="border-t border-[#EEF0EA]"><td className="py-1.5 pr-2 truncate max-w-[200px]">{p.title}</td><td>{p.qty} pcs</td><td className="text-right">₹{p.revenue}</td>{T.hasCostData && <td className="text-right text-gray-500">{p.hasCost ? `₹${p.profit}` : "-"}</td>}</tr>)}</tbody></table>
            </div>
            <div className="bg-white border border-[#DDE2D8] rounded-xl p-4">
              <div className="flex justify-between mb-2"><h2 className="font-semibold">Top buyers</h2><button onClick={() => csv("top-buyers", d.topBuyers)} className="text-xs flex items-center gap-1"><Download size={12} /> CSV</button></div>
              <table className="w-full text-sm"><tbody>{d.topBuyers.map((p) => <tr key={p.phone + p.name} className="border-t border-[#EEF0EA]"><td className="py-1.5 pr-2 truncate max-w-[200px]">{p.name}</td><td>{p.orders} orders</td><td className="text-right">₹{p.spent}</td></tr>)}</tbody></table>
            </div>
            <div className="bg-white border border-[#DDE2D8] rounded-xl p-4 lg:col-span-2">
              <h2 className="font-semibold mb-2">State-wise sales</h2>
              <div style={{ height: 220 }}><ResponsiveContainer><BarChart data={d.byState}><XAxis dataKey="state" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="amount" fill="#F2A93B" /></BarChart></ResponsiveContainer></div>
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
