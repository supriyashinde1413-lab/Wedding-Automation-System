import React, { useEffect, useState } from "react";
import { TRANSLATIONS } from "./translations";
import type { SupportedLanguage } from "./types";
import { GLOBAL_LANGUAGE_STORAGE_KEY, LanguageContext } from "./useLanguage";

function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === "en" || value === "mr";
}

function readStoredLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(GLOBAL_LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return "en";
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<SupportedLanguage>(readStoredLanguage);

  const setLang = (nextLang: SupportedLanguage) => {
    if (!isSupportedLanguage(nextLang)) return;
    setLangState(nextLang);
    try {
      localStorage.setItem(GLOBAL_LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write errors in restricted environments
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: TRANSLATIONS[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};
