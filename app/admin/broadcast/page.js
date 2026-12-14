"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { Radio, Volume2, CheckCircle2 } from "lucide-react";

export default function AdminBroadcastPage() {
  const [message, setMessage] = useState("");
  const [speak, setSpeak] = useState(true);
  const [sending, setSending] = useState(false);
  const [current, setCurrent] = useState(null); // the currently-live broadcast, if any
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const load = async () => {
    try {
      const res = await fetch("/api/admin/broadcast");
      if (res.status === 401) return router.push("/admin/login");
      const data = await res.json();
      setCurrent(data.broadcast || null);
      // Pre-fill the form with what's currently live, so refreshing this page
      // shows the real state instead of always looking empty.
      if (data.broadcast) {
        setMessage(data.broadcast.message);
        setSpeak(data.broadcast.speak);
      }
    } catch {
      toast.error("Current broadcast load nahi ho paya. Page reload karke try karein.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const send = async () => {
    if (!message.trim()) return toast.error("Message likhein.");
    setSending(true);
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, speak }),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success("Broadcast bhej diya! Sabhi live visitors ko dikhega.");
        setCurrent(data.broadcast);
      }
    } catch {
      toast.error("Broadcast bhej nahi paya, dobara try karein.");
    } finally {
      setSending(false);
    }
  };

  const stop = async () => {
    try {
      const res = await fetch("/api/admin/broadcast", { method: "DELETE" });
      if (!res.ok) {
        toast.error("Broadcast band nahi ho paya, dobara try karein.");
        return;
      }
      toast.success("Broadcast band kar diya.");
      setCurrent(null);
      setMessage("");
    } catch {
      toast.error("Broadcast band nahi ho paya, dobara try karein.");
    }
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-2 flex items-center gap-2">
        <Radio size={22} /> Live Broadcast
      </h1>
      <p className="text-gray-500 text-sm mb-6 max-w-xl">
        Yahan se aap ek message bhej sakte hain jo website par abhi maujood har visitor ko
        banner ke roop me turant dikhega. &quot;Read aloud&quot; on karne par ye message har
        visitor ke browser me text-to-speech (आवाज़) ke through bhi sunaya jayega.
      </p>

      {!loading && current && (
        <div className="flex items-center gap-2 bg-[#1F8A5F]/10 text-[#1F8A5F] rounded-lg px-4 py-3 mb-4 max-w-xl text-sm">
          <CheckCircle2 size={18} />
          <span>
            Abhi <strong>live</strong> hai — visitors ko ye message dikh raha hai. Neeche edit
            karke dobara bhej sakte hain, ya &ldquo;Stop&rdquo; karke band kar sakte hain.
          </span>
        </div>
      )}

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 max-w-xl flex flex-col gap-4">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Jaise: Aaj sirf 2 ghante ke liye Fashion category par extra 10% off!"
          className="border border-[#DDE2D8] rounded-lg px-3 py-2 min-h-[100px]"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} />
          <Volume2 size={16} /> Visitors ke device par bhi bolke sunayein (Text-to-Speech)
        </label>
        <div className="flex gap-3">
          <button onClick={send} disabled={sending} className="flex-1 bg-[#0F3D3E] text-white py-3 rounded-full font-medium">
            {sending ? "Bhej rahe hain..." : current ? "Update Karke Dobara Bhejein" : "Broadcast Bhejein"}
          </button>
          {current && (
            <button onClick={stop} className="px-5 border border-[#DDE2D8] rounded-full text-sm">
              Stop
            </button>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
