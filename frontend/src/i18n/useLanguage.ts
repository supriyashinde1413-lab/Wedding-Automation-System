import { createContext, useContext } from "react";
import type { AppTranslations, SupportedLanguage } from "./types";

export const GLOBAL_LANGUAGE_STORAGE_KEY = "aura_lang";

export interface LanguageContextValue {
  lang: SupportedLanguage;
  setLang: (nextLang: SupportedLanguage) => void;
  t: AppTranslations;
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
