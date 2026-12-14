"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { CloudUpload, Link2 } from "lucide-react";

export default function AdminBackupPage() {
  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);
  const [serviceAccountJson, setServiceAccountJson] = useState("");
  const [folderId, setFolderId] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const router = useRouter();

  const load = async () => {
    const res = await fetch("/api/admin/settings");
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setSettings(data.settings);
    setFolderId(data.settings?.googleDrive?.folderId || "");

    const logRes = await fetch("/api/admin/backup/export");
    const logData = await logRes.json();
    setLogs(logData.logs || []);
  };

  useEffect(() => { load(); }, []);

  const connect = async () => {
    if (!serviceAccountJson) return toast.error("Service account JSON paste karein.");
    setConnecting(true);
    try {
      const res = await fetch("/api/admin/backup/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceAccountJson, folderId }),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success("Google Drive connect ho gaya!");
        load();
      }
    } finally {
      setConnecting(false);
    }
  };

  const toggleAutoExport = async (enabled) => {
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoExport: { ...settings.autoExport, enabled } }),
    });
    load();
  };

  const setFrequency = async (frequencyDays) => {
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoExport: { ...settings.autoExport, frequencyDays } }),
    });
    load();
  };

  const toggleDelete = async (deleteAfterExport) => {
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoExport: { ...settings.autoExport, deleteAfterExport } }),
    });
    load();
  };

  const exportNow = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/backup/export", { method: "POST" });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success("Backup Google Drive par ho gaya!");
        load();
      }
    } finally {
      setExporting(false);
    }
  };

  if (!settings) return <AdminShell><p>Loading...</p></AdminShell>;

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-2 flex items-center gap-2">
        <CloudUpload size={22} /> Backup to Google Drive
      </h1>
      <p className="text-gray-500 text-sm mb-6 max-w-xl">
        Aapke <strong>sabhi orders</strong> (jitne bhi ab tak aaye hain) ki poori sheet Excel file me
        convert hokar aapke Google Drive folder me save ho jayegi. Agar aap chahein to export ke baad
        (sirf delivered/cancelled) orders database se hata bhi diye jayenge — taaki database halka
        rahe. Ye sab neeche se aap control kar sakte hain.
      </p>

      {!settings.googleDrive?.connected ? (
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 max-w-xl flex flex-col gap-3">
          <p className="text-sm text-gray-600">
            <strong>Kaise connect karein:</strong> Google Cloud Console me ek Service Account banayein,
            uski JSON key download karein, aur apne Google Drive ke us folder ko us service account
            ke email ke saath &quot;Editor&quot; access se share karein jaha backups save karni hain.
            Folder ka ID URL me last part hota hai. Poori steps README.md file me hain.
          </p>
          <textarea
            placeholder="Service Account JSON yahan paste karein"
            value={serviceAccountJson}
            onChange={(e) => setServiceAccountJson(e.target.value)}
            className="border border-[#DDE2D8] rounded-lg px-3 py-2 min-h-[120px] font-mono text-xs"
          />
          <div className="flex items-center gap-2 border border-[#DDE2D8] rounded-lg px-3 py-2">
            <Link2 size={16} className="text-gray-400" />
            <input
              placeholder="Google Drive Folder ID"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="flex-1 outline-none text-sm"
            />
          </div>
          <button onClick={connect} disabled={connecting} className="bg-[#0F3D3E] text-white py-3 rounded-full font-medium">
            {connecting ? "Connecting..." : "Connect Google Drive"}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 max-w-xl flex flex-col gap-4">
          <p className="text-sm text-[#1F8A5F] font-medium">✅ Google Drive Connected</p>

          <label className="flex items-center justify-between">
            <span className="text-sm">Auto-export chalu rakhein</span>
            <input
              type="checkbox"
              checked={settings.autoExport?.enabled}
              onChange={(e) => toggleAutoExport(e.target.checked)}
            />
          </label>

          <div className="flex items-center justify-between">
            <span className="text-sm">Har kitne din me export ho</span>
            <input
              type="number"
              min={1}
              value={settings.autoExport?.frequencyDays || 2}
              onChange={(e) => setFrequency(+e.target.value)}
              className="w-20 border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm"
            />
          </div>

          <label className="flex items-center justify-between">
            <span className="text-sm">Export ke baad database se delete kar dein</span>
            <input
              type="checkbox"
              checked={settings.autoExport?.deleteAfterExport !== false}
              onChange={(e) => toggleDelete(e.target.checked)}
            />
          </label>
          <p className="text-xs text-gray-400 -mt-2">
            Har export me <strong>sabhi orders ki sheet</strong> banti hai. Delete sirf Delivered ya
            Cancelled ho chuke orders ke liye hota hai — active/pending orders kabhi delete nahi honge,
            taaki tracking aur abandoned-checkout list kaam karte rahein.
          </p>

          <p className="text-xs text-gray-400">
            Last auto-export: {settings.autoExport?.lastRunAt ? new Date(settings.autoExport.lastRunAt).toLocaleString("en-IN") : "Kabhi nahi"}
          </p>

          <button onClick={exportNow} disabled={exporting} className="bg-[#F2A93B] text-[#0A2B2C] py-3 rounded-full font-semibold">
            {exporting ? "Export ho raha hai..." : "Export Now (Manual)"}
          </button>
        </div>
      )}

      <div className="mt-8 max-w-xl">
        <h2 className="font-semibold mb-3">Export History</h2>
        <div className="flex flex-col gap-2">
          {logs.map((log) => (
            <div key={log._id} className="bg-white border border-[#DDE2D8] rounded-lg p-3 text-sm flex justify-between">
              <span>{log.fileName}</span>
              <span className={log.status === "success" ? "text-[#1F8A5F]" : "text-[#E8583F]"}>
                {log.status} · {log.ordersExported} exported · {log.ordersDeleted || 0} deleted
              </span>
            </div>
          ))}
          {logs.length === 0 && <p className="text-gray-400 text-sm">Abhi tak koi export nahi hua.</p>}
        </div>
      </div>
    </AdminShell>
  );
}
