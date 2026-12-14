"use client";

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAlert } from "@/context/AlertContext";

export default function LiveBroadcastListener() {
  const { broadcast } = useAlert();
  const lastIdRef = useRef(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    if (!broadcast || broadcast._id === lastIdRef.current) return;
    lastIdRef.current = broadcast._id;

    setBanner(broadcast.message);
    toast(broadcast.message, { icon: "📢", duration: 6000 });
    if (broadcast.speak && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(broadcast.message);
      utter.lang = "hi-IN";
      window.speechSynthesis.speak(utter);
    }
    const timeout = setTimeout(() => setBanner(null), 8000);
    return () => clearTimeout(timeout);
  }, [broadcast]);

  if (!banner) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--pine)] text-white px-5 py-3 rounded-full shadow-lg text-sm max-w-[90vw]">
      📢 {banner}
    </div>
  );
}
