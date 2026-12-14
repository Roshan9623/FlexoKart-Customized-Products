"use client";

import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { DEFAULT_TRANSLATIONS } from "@/lib/i18nDefaults";

const LanguageContext = createContext(null);
const STORAGE_KEY = "gs_lang";

// Code-level English fallback so text never shows as a raw key, even before
// the DB has been seeded or if a translation is missing for a given key.
const FALLBACK_EN = Object.fromEntries(DEFAULT_TRANSLATIONS.map((t) => [t.key, t.en]));

export function LanguageProvider({ children }) {
  const [languages, setLanguages] = useState([{ code: "en", name: "English", nativeName: "English" }]);
  const [translations, setTranslations] = useState({});
  const [defaultCode, setDefaultCode] = useState("en");
  const [lang, setLangState] = useState("en");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/languages")
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        setLanguages(data.languages?.length ? data.languages : languages);
        setTranslations(data.translations || {});
        setDefaultCode(data.defaultCode || "en");

        const saved = window.localStorage.getItem(STORAGE_KEY);
        const activeCodes = (data.languages || []).map((l) => l.code);
        if (saved && activeCodes.includes(saved)) {
          setLangState(saved);
        } else {
          setLangState(data.defaultCode || "en");
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLang = useCallback((code) => {
    setLangState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {}
  }, []);

  const t = useCallback(
    (key) => {
      return (
        translations[key]?.[lang] ||
        translations[key]?.[defaultCode] ||
        FALLBACK_EN[key] ||
        key
      );
    },
    [translations, lang, defaultCode]
  );

  const value = useMemo(
    () => ({ languages, lang, setLang, t, loaded }),
    [languages, lang, setLang, t, loaded]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
