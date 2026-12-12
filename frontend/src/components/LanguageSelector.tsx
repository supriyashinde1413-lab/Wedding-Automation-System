import React from "react";
import { useLanguage } from "../i18n/useLanguage";

interface LanguageSelectorProps {
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ className = "" }) => {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      className={`aura-lang-selector ${className}`.trim()}
      role="group"
      aria-label={t.common.languageLabel}
    >
      <button
        type="button"
        className={`aura-lang-btn ${lang === "en" ? "active" : ""}`}
        aria-pressed={lang === "en"}
        onClick={() => setLang("en")}
      >
        {t.common.englishOption}
      </button>
      <button
        type="button"
        className={`aura-lang-btn ${lang === "mr" ? "active" : ""}`}
        aria-pressed={lang === "mr"}
        onClick={() => setLang("mr")}
      >
        {t.common.marathiOption}
      </button>
    </div>
  );
};
