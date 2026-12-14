"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { Eye, ShoppingBag, IndianRupee, Clock, Radio, FileText } from "lucide-react";

const COLORS = ["#0F3D3E", "#F2A93B", "#E8583F", "#1F8A5F"];

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-[#DDE2D8] flex items-center gap-4">
      <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: `${accent}20`, color: accent }}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-xl font-semibold">{value}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const load = () =>
      fetch("/api/admin/dashboard").then(async (res) => {
        if (res.status === 401) return router.push("/admin/login");
        setData(await res.json());
      });
    load();
    const id = setInterval(load, 20000); // live numbers refresh by themselves
    return () => clearInterval(id);
  }, [router]);

  if (!data) return <AdminShell><p>Loading...</p></AdminShell>;

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard icon={Radio} label="Live Visitors Now" value={data.liveNow ?? 0} accent="#1F8A5F" />
        <StatCard icon={FileText} label="New Quote Requests" value={data.newQuotes ?? 0} accent="#0F3D3E" />
        <div className="col-span-2 bg-white rounded-xl p-4 border border-[#DDE2D8]">
          <p className="text-xs text-gray-500 mb-1">Abhi kaun si page par (live)</p>
          {(data.livePages || []).length === 0 && <p className="text-sm text-gray-400">Koi live visitor nahi</p>}
          {(data.livePages || []).map((p) => (
            <p key={p._id} className="text-sm flex justify-between"><span className="truncate">{p._id}</span><strong>{p.count}</strong></p>
          ))}
        </div>
      </div>
      {(data.lowStock || []).length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <p className="font-semibold text-amber-800 mb-2">⚠️ Low / Out of stock ({data.lowStock.length}+)</p>
          {data.lowStock.map((p) => (
            <p key={p.id} className="text-sm flex justify-between"><span className="truncate pr-3">{p.title}</span><strong className={p.stock <= 0 ? "text-[#E8583F]" : ""}>{p.stock <= 0 ? "Out" : p.stock}</strong></p>
          ))}
          <a href="/admin/inventory" className="text-xs underline text-amber-800 mt-2 inline-block">Inventory page kholein →</a>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Eye} label="Visitors Today" value={data.visitorsToday} accent="#0F3D3E" />
        <StatCard icon={ShoppingBag} label="Orders Today" value={data.ordersToday} accent="#F2A93B" />
        <StatCard icon={IndianRupee} label="Sales Today" value={`₹${data.salesToday}`} accent="#1F8A5F" />
        <StatCard icon={Clock} label="Abandoned Checkouts" value={data.abandonedCount} accent="#E8583F" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl p-5 border border-[#DDE2D8]">
          <h2 className="font-semibold mb-4">Sales by Month</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.salesByMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Line type="monotone" dataKey="total" stroke="#0F3D3E" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#DDE2D8]">
          <h2 className="font-semibold mb-4">Sales by City (Top 10)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.salesByCity}>
              <XAxis dataKey="_id" fontSize={11} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="total" fill="#F2A93B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#DDE2D8]">
          <h2 className="font-semibold mb-4">Sales by Gender</h2>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={data.salesByGender} dataKey="total" nameKey="_id" outerRadius={90} label>
                {data.salesByGender.map((entry, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#DDE2D8]">
          <h2 className="font-semibold mb-4">Recent Orders</h2>
          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {data.recentOrders.map((o) => (
              <div key={o._id} className="flex justify-between text-sm border-b border-[#EEF0EA] pb-2">
                <span>{o.orderNumber}</span>
                <span className="capitalize text-gray-500">{o.status}</span>
                <span className="font-medium">₹{o.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div className="bg-white rounded-xl p-4 border border-[#DDE2D8]">Total Orders: <strong>{data.totalOrders}</strong></div>
        <div className="bg-white rounded-xl p-4 border border-[#DDE2D8]">Total Sales: <strong>₹{data.totalSales}</strong></div>
        <div className="bg-white rounded-xl p-4 border border-[#DDE2D8]">New Product Requests: <strong>{data.pendingRequests}</strong></div>
        <div className="bg-white rounded-xl p-4 border border-[#DDE2D8]">Feedback Today: <strong>{data.newFeedback}</strong></div>
      </div>
    </AdminShell>
  );
}
