import { create } from 'zustand';
import { Language, translations, TranslationSchema } from './translations';


interface LanguageStore {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: TranslationSchema;
}

function readSavedLanguage(): string | null {
  try {
    return typeof window !== 'undefined' ? localStorage.getItem('roofray_language') : null;
  } catch {
    // Storage blocked by the browser: start in the default language instead of failing to load.
    return null;
  }
}

const savedLang = readSavedLanguage() as Language | null;
const initialLanguage: Language = savedLang === 'bn' || savedLang === 'en' ? savedLang : 'bn';

export const useLanguage = create<LanguageStore>((set) => ({
  language: initialLanguage,
  t: translations[initialLanguage],
  setLanguage: (lang: Language) => {
    try {
      localStorage.setItem('roofray_language', lang);
    } catch {
      // ignore
    }
    set({ language: lang, t: translations[lang] });
  },
  toggleLanguage: () => {
    set((state) => {
      const nextLang = state.language === 'en' ? 'bn' : 'en';
      try {
        localStorage.setItem('roofray_language', nextLang);
      } catch {
        // ignore
      }
      return { language: nextLang, t: translations[nextLang] };
    });
  },
}));

/** Screen readers pronounce the page by this attribute, so it follows the language shown. */
function declareLanguage(language: Language) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  document.documentElement.lang = language;
  document.title = translations[language].app.documentTitle;
}

declareLanguage(initialLanguage);
useLanguage.subscribe((state) => declareLanguage(state.language));
