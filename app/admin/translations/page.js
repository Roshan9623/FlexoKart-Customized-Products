"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { Search } from "lucide-react";

export default function AdminTranslationsPage() {
  const [translations, setTranslations] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [search, setSearch] = useState("");
  const [savingKey, setSavingKey] = useState("");
  const router = useRouter();

  const load = async () => {
    const [tRes, lRes] = await Promise.all([
      fetch("/api/admin/translations"),
      fetch("/api/admin/languages"),
    ]);
    if (tRes.status === 401) return router.push("/admin/login");
    const tData = await tRes.json();
    const lData = await lRes.json();
    setTranslations(tData.translations || []);
    setLanguages(lData.languages || []);
  };

  useEffect(() => { load(); }, []);

  const grouped = useMemo(() => {
    const filtered = translations.filter(
      (t) =>
        !search ||
        t.key.toLowerCase().includes(search.toLowerCase()) ||
        Object.values(t.values || {}).some((v) => v?.toLowerCase().includes(search.toLowerCase()))
    );
    const groups = {};
    for (const t of filtered) {
      const g = t.group || "general";
      if (!groups[g]) groups[g] = [];
      groups[g].push(t);
    }
    return groups;
  }, [translations, search]);

  const updateValue = (key, code, value) => {
    setTranslations((prev) =>
      prev.map((t) => (t.key === key ? { ...t, values: { ...t.values, [code]: value } } : t))
    );
  };

  const save = async (translation) => {
    setSavingKey(translation.key);
    try {
      const res = await fetch("/api/admin/translations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(translation),
      });
      if (!res.ok) {
        toast.error("Save nahi ho paya, dobara try karein.");
        return;
      }
      toast.success("Save ho gaya!");
    } catch {
      toast.error("Save nahi ho paya, dobara try karein.");
    } finally {
      setSavingKey("");
    }
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-2">Translations</h1>
      <p className="text-gray-500 text-sm mb-6 max-w-xl">
        Har row ek website text hai. Har language ke column me uska translation likhein aur Save
        dabayein. Naya language add karne ke liye pehle Languages page use karein.
      </p>

      <div className="flex items-center bg-white border border-[#DDE2D8] rounded-full px-3 py-2 mb-4 max-w-sm">
        <Search size={16} className="text-gray-400" />
        <input
          placeholder="Text search karein..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-2 outline-none text-sm"
        />
      </div>

      {Object.entries(grouped).map(([group, items]) => (
        <div key={group} className="mb-8">
          <h2 className="font-semibold mb-3">{group}</h2>
          <div className="bg-white rounded-xl border border-[#DDE2D8] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F6F1] text-left text-gray-500">
                <tr>
                  <th className="p-3 min-w-[180px]">Key</th>
                  {languages.map((l) => (
                    <th key={l.code} className="p-3 min-w-[200px]">{l.name} ({l.code})</th>
                  ))}
                  <th className="p-3 w-20"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.key} className="border-t border-[#EEF0EA] align-top">
                    <td className="p-3 text-gray-400 font-mono text-xs">{t.key}</td>
                    {languages.map((l) => (
                      <td key={l.code} className="p-2">
                        <textarea
                          value={t.values?.[l.code] || ""}
                          onChange={(e) => updateValue(t.key, l.code, e.target.value)}
                          className="w-full border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm min-h-[38px]"
                        />
                      </td>
                    ))}
                    <td className="p-3">
                      <button
                        onClick={() => save(t)}
                        disabled={savingKey === t.key}
                        className="text-xs bg-[#0F3D3E] text-white px-3 py-1.5 rounded-full"
                      >
                        {savingKey === t.key ? "..." : "Save"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </AdminShell>
  );
}
