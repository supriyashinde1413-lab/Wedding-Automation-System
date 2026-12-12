import type { AppTranslations, SupportedLanguage } from "./types";
import { commonTranslations } from "./locales/common";
import { authTranslations } from "./locales/auth";
import { navTranslations } from "./locales/nav";
import { dashboardTranslations } from "./locales/dashboard";

export const TRANSLATIONS: Record<SupportedLanguage, AppTranslations> = {
  en: {
    common: commonTranslations.en,
    auth: authTranslations.en,
    nav: navTranslations.en,
    dashboard: dashboardTranslations.en,
  },
  mr: {
    common: commonTranslations.mr,
    auth: authTranslations.mr,
    nav: navTranslations.mr,
    dashboard: dashboardTranslations.mr,
  },
};
