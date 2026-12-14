"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { PERMISSIONS } from "@/lib/permissions";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";

const inp = "border border-[#DDE2D8] rounded-lg px-3 py-2 text-sm w-full";
const PRESETS = {
  "Order manager": ["dashboard", "orders", "quotes", "customers"],
  "Product manager": ["dashboard", "products", "inventory"],
  "Marketing": ["dashboard", "marketing", "content", "reviews"],
  "Accountant": ["dashboard", "orders", "reports"],
};

export default function StaffPage() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", perms: ["dashboard"] });

  const load = async () => {
    const r = await fetch("/api/admin/staff");
    const d = await r.json();
    if (d.error) setErr(d.error); else setList(d.staff);
  };
  useEffect(() => { load(); }, []);

  const toggle = (arr, k) => (arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]);

  const create = async (e) => {
    e.preventDefault();
    const d = await (await fetch("/api/admin/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) })).json();
    if (d.error) return toast.error(d.error);
    toast.success("Staff account ban gaya");
    setForm({ name: "", email: "", password: "", perms: ["dashboard"] });
    load();
  };
  const update = async (id, body) => {
    const d = await (await fetch(`/api/admin/staff/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
    if (d.error) return toast.error(d.error);
    toast.success("Updated");
    load();
  };
  const remove = async (id) => {
    if (!confirm("Ye staff account delete karein?")) return;
    await fetch(`/api/admin/staff/${id}`, { method: "DELETE" });
    load();
  };

  if (err) return <AdminShell><p className="text-[#E8583F]">{err}</p></AdminShell>;

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-2">Staff & Roles</h1>
      <p className="text-sm text-gray-500 mb-6">Staff apne email/password se /admin/login par login karega aur sirf wahi sections dekhega jo aap tick karoge. Aapka owner login (ADMIN_EMAIL) hamesha full access rakhta hai.</p>

      <form onSubmit={create} className="bg-white border border-[#DDE2D8] rounded-xl p-5 mb-6">
        <h2 className="font-semibold mb-3">Naya staff add karein</h2>
        <div className="grid md:grid-cols-3 gap-3 mb-3">
          <input required className={inp} placeholder="Naam" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required type="email" className={inp} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required type="text" className={inp} placeholder="Password (min 6)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-2 mb-2">
          {Object.entries(PRESETS).map(([n, p]) => (
            <button type="button" key={n} onClick={() => setForm({ ...form, perms: p })} className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1">{n}</button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-1 mb-3">
          {PERMISSIONS.map((p) => (
            <label key={p.key} className="text-sm flex items-center gap-2"><input type="checkbox" checked={form.perms.includes(p.key)} onChange={() => setForm({ ...form, perms: toggle(form.perms, p.key) })} /> {p.label}</label>
          ))}
        </div>
        <button className="bg-[#0F3D3E] text-white px-5 py-2 rounded-full text-sm">Create staff</button>
      </form>

      {list?.map((s) => (
        <div key={s._id} className="bg-white border border-[#DDE2D8] rounded-xl p-5 mb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <p className="font-semibold">{s.name} <span className="text-gray-400 font-normal text-sm">{s.email}</span></p>
              <p className="text-xs text-gray-400">Last login: {s.lastLoginAt ? new Date(s.lastLoginAt).toLocaleString("en-IN") : "kabhi nahi"}</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm flex items-center gap-1"><input type="checkbox" checked={s.active} onChange={(e) => update(s._id, { active: e.target.checked })} /> Active</label>
              <button onClick={() => remove(s._id)}><Trash2 size={16} className="text-[#E8583F]" /></button>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-1 mb-2">
            {PERMISSIONS.map((p) => (
              <label key={p.key} className="text-sm flex items-center gap-2"><input type="checkbox" checked={s.perms.includes(p.key)} onChange={() => update(s._id, { perms: toggle(s.perms, p.key) })} /> {p.label}</label>
            ))}
          </div>
          <input className={`${inp} max-w-xs`} placeholder="Naya password (optional)" onBlur={(e) => { if (e.target.value) { update(s._id, { password: e.target.value }); e.target.value = ""; } }} />
        </div>
      ))}
      {list?.length === 0 && <p className="text-gray-400">Abhi koi staff nahi.</p>}
    </AdminShell>
  );
}
