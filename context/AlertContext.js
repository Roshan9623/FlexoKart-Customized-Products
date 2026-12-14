"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

const AlertContext = createContext({ announcementBar: null, broadcast: null });

export function AlertProvider({ children }) {
  const [state, setState] = useState({ announcementBar: null, broadcast: null });
  const inFlightRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    const poll = async () => {
      // Prevents overlapping requests piling up if one is ever slow (e.g. a
      // network hiccup) - without this guard, setInterval keeps firing every
      // 8s regardless of whether the previous fetch finished.
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const res = await fetch("/api/alert");
        const data = await res.json();
        if (mounted) setState(data);
      } catch {
      } finally {
        inFlightRef.current = false;
      }
    };

    poll();
    const interval = setInterval(poll, 8000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return <AlertContext.Provider value={state}>{children}</AlertContext.Provider>;
}

export function useAlert() {
  return useContext(AlertContext);
}
