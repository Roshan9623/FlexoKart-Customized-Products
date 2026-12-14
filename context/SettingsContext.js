"use client";

import { createContext, useContext, useEffect, useState } from "react";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (mounted) setSettings(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

// Returns null until loaded - components should handle that gracefully
// (same as before, when each one fetched independently).
export function useSettings() {
  return useContext(SettingsContext);
}
