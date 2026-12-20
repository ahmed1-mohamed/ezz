import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enTranslation from "./locales/en/translation.json";
import arTranslation from "./locales/ar/translation.json";

export function getPreferredLanguage() {
  try {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem("appLanguage") : null;
    if (saved === "ar" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return "en";
}

function getInitialLanguage() {
  if (typeof window !== "undefined" && window.location && window.location.pathname) {
    const match = window.location.pathname.match(/^\/(ar|en)(\/|$)/);
    if (match) {
      return match[1];
    }
  }
  return getPreferredLanguage();
}

const initialLanguage = getInitialLanguage();

function setDocumentDirection(language) {
  if (typeof document !== "undefined") {
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
  }
}

setDocumentDirection(initialLanguage);

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: enTranslation },
    ar: { translation: arTranslation },
  },
  lng: initialLanguage,
  fallbackLng: "ar",
  interpolation: {
    escapeValue: false,
  },
});

export function setLanguage(language) {
  i18n.changeLanguage(language);
  localStorage.setItem("appLanguage", language);
  setDocumentDirection(language);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("appLanguageChanged", { detail: language }));
  }
}

export default i18n;
