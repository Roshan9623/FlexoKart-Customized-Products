"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { Plus, Star, Trash2 } from "lucide-react";

export default function AdminLanguagesPage() {
  const [languages, setLanguages] = useState([]);
  const [form, setForm] = useState({ code: "", name: "", nativeName: "" });
  const router = useRouter();

  const load = async () => {
    const res = await fetch("/api/admin/languages");
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setLanguages(data.languages || []);
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/languages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.error) toast.error(data.error);
    else {
      toast.success("Language add ho gayi! Ab Translations page se text bhar dein.");
      setForm({ code: "", name: "", nativeName: "" });
      load();
    }
  };

  const toggleActive = async (lang) => {
    await fetch(`/api/admin/languages/${lang._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !lang.active }),
    });
    load();
  };

  const makeDefault = async (lang) => {
    await fetch(`/api/admin/languages/${lang._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true, active: true }),
    });
    load();
  };

  const remove = async (lang) => {
    if (!confirm(`${lang.name} language delete karni hai?`)) return;
    const res = await fetch(`/api/admin/languages/${lang._id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.error) toast.error(data.error);
    else load();
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-2">Languages</h1>
      <p className="text-gray-500 text-sm mb-6 max-w-xl">
        Yahan aap website par kaunsi languages available hongi wo set kar sakte hain. Naya language
        add karne ke baad, uska text <strong>Translations</strong> page se bharein — hum text
        automatically translate nahi karte, aapko khud values bharni hongi.
      </p>

      <form onSubmit={create} className="bg-white border border-[#DDE2D8] rounded-xl p-5 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <input required placeholder="Code (e.g. ta, bn, gu)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <input required placeholder="Name (e.g. Tamil)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <input placeholder="Native name (e.g. தமிழ்)" value={form.nativeName} onChange={(e) => setForm({ ...form, nativeName: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <button className="bg-[#0F3D3E] text-white rounded-lg px-3 py-2 flex items-center justify-center gap-1">
          <Plus size={16} /> Add Language
        </button>
      </form>

      <div className="bg-white rounded-xl border border-[#DDE2D8] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F6F1] text-left text-gray-500">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Name</th>
              <th className="p-3">Native Name</th>
              <th className="p-3">Visible to customers</th>
              <th className="p-3">Default</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {languages.map((l) => (
              <tr key={l._id} className="border-t border-[#EEF0EA]">
                <td className="p-3 uppercase font-medium">{l.code}</td>
                <td className="p-3">{l.name}</td>
                <td className="p-3">{l.nativeName}</td>
                <td className="p-3">
                  <button
                    onClick={() => toggleActive(l)}
                    disabled={l.isDefault}
                    className={`text-xs px-3 py-1 rounded-full ${l.active ? "bg-[#1F8A5F]/15 text-[#1F8A5F]" : "bg-gray-100 text-gray-500"}`}
                  >
                    {l.active ? "Visible" : "Hidden"}
                  </button>
                </td>
                <td className="p-3">
                  {l.isDefault ? (
                    <Star size={16} className="text-[#F2A93B]" fill="#F2A93B" />
                  ) : (
                    <button onClick={() => makeDefault(l)} className="text-xs text-gray-400 underline">
                      Make default
                    </button>
                  )}
                </td>
                <td className="p-3">
                  {!l.isDefault && (
                    <button onClick={() => remove(l)}><Trash2 size={16} className="text-[#E8583F]" /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
