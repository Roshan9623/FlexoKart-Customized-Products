"use client";

import { useEffect, useState } from "react";
import { Palette } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

const THEMES = [
  { id: "light", label: "Aurora", dot: "#5B3DF5" },
  { id: "dark", label: "Midnight", dot: "#16132E" },
  { id: "ocean", label: "Ocean", dot: "#0A84C6" },
  { id: "royal", label: "Royal", dot: "#1E2A5E" },
  { id: "sunset", label: "Sunset", dot: "#F2542D" },
  { id: "emerald", label: "Emerald", dot: "#0B9F6E" },
];

export function applyTheme(id) {
  document.documentElement.setAttribute("data-theme", id);
  try { localStorage.setItem("fk_theme", id); } catch {}
}

export default function ThemeSwitcher({ mobile }) {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("light");

  useEffect(() => {
    setCurrent(document.documentElement.getAttribute("data-theme") || "light");
  }, []);

  // admin's default theme applies only until the visitor picks their own
  useEffect(() => {
    const def = settings?.theme?.defaultTheme;
    let saved = null;
    try { saved = localStorage.getItem("fk_theme"); } catch {}
    if (!saved && def) { applyTheme(def); setCurrent(def); try { localStorage.removeItem("fk_theme"); } catch {} }
  }, [settings?.theme?.defaultTheme]);

  if (settings?.theme?.showSwitcher === false) return null;
  const enabled = settings?.theme?.enabled?.length ? settings.theme.enabled : THEMES.map((t) => t.id);
  const list = THEMES.filter((t) => enabled.includes(t.id));

  return (
    <div className={mobile ? "" : "relative"}>
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1 px-3 py-2 rounded-full text-sm hover:bg-[var(--paper)]" aria-label="Theme">
        <Palette size={18} /> {mobile && <span>Theme</span>}
      </button>
      {open && (
        <div className={mobile ? "mt-2 flex flex-wrap gap-2" : "absolute right-0 mt-3 w-44 bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] rounded-2xl shadow-soft p-2 z-50 flex flex-col"}>
          {list.map((t) => (
            <button
              key={t.id}
              onClick={() => { applyTheme(t.id); setCurrent(t.id); setOpen(false); }}
              className={`flex items-center gap-2 px-2 py-1.5 rounded text-sm hover:bg-[var(--paper)] ${current === t.id ? "font-semibold" : ""}`}
            >
              <span className="w-4 h-4 rounded-full border border-black/20" style={{ background: t.dot }} /> {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
