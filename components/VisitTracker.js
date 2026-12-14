"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";

function getSessionId() {
  let id = window.sessionStorage.getItem("gs_session_id");
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now();
    window.sessionStorage.setItem("gs_session_id", id);
  }
  return id;
}

export default function VisitTracker() {
  const pathname = usePathname();
  const settings = useSettings();
  const liveOn = settings?.features?.liveVisitors !== false;

  useEffect(() => {
    // Schedule visit tracking when the browser is idle to avoid slowing down navigation
    const schedule =
      typeof window !== "undefined" && typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback
        : (cb) => setTimeout(cb, 1200);

    const handle = schedule(() => {
      const sessionId = getSessionId();
      fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, page: pathname }),
        keepalive: true,
      }).catch(() => {});
    });

    return () => {
      if (typeof window !== "undefined" && typeof window.cancelIdleCallback === "function" && typeof handle === "number") {
        window.cancelIdleCallback(handle);
      } else {
        clearTimeout(handle);
      }
    };
  }, [pathname]);

  // Live-visitor heartbeat: every 30s while the tab is visible
  useEffect(() => {
    if (!liveOn) return;
    const beat = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: getSessionId(), page: pathname }),
        keepalive: true,
      }).catch(() => {});
    };
    beat();
    const id = setInterval(beat, 30000);
    return () => clearInterval(id);
  }, [pathname, liveOn]);

  return null;
}







// "use client";

// import { useEffect } from "react";
// import { usePathname } from "next/navigation";

// function getSessionId() {
//   let id = window.sessionStorage.getItem("gs_session_id");
//   if (!id) {
//     id = Math.random().toString(36).slice(2) + Date.now();
//     window.sessionStorage.setItem("gs_session_id", id);
//   }
//   return id;
// }

// export default function VisitTracker() {
//   const pathname = usePathname();

//   useEffect(() => {
//     const sessionId = getSessionId();
//     fetch("/api/visit", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ sessionId, page: pathname }),
//     }).catch(() => {});
//   }, [pathname]);

//   return null;
// }
