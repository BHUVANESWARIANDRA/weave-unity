import React, { createContext, useContext, useEffect, useState } from "react";
import { TRANSLATIONS, type Language, type TranslationKey } from "@/lib/translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  isInitialLangSet: boolean;
  completeLanguageSelection: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANG_KEY = "weavetrack_lang";
const LANG_SET_KEY = "weavetrack_lang_selected";

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Safe default for Server-Side Rendering (SSR)
  const [language, setLanguageState] = useState<Language>("en");
  const [isInitialLangSet, setIsInitialLangSet] = useState<boolean>(true);

  // Client-side initialization after mount
  useEffect(() => {
    if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
      try {
        const savedLang = localStorage.getItem(LANG_KEY);
        if (savedLang === "te" || savedLang === "en") {
          setLanguageState(savedLang);
        }

        const isSelected = localStorage.getItem(LANG_SET_KEY);
        setIsInitialLangSet(isSelected === "true");
      } catch (e) {
        console.warn("Failed to access localStorage for language settings:", e);
      }
    }
  }, []);

  // Save to localStorage & update DOM lang attribute on language change
  useEffect(() => {
    if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(LANG_KEY, language);
        if (document?.documentElement) {
          document.documentElement.lang = language;
        }
      } catch (e) {
        console.warn("Failed to save language to localStorage:", e);
      }
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(LANG_KEY, lang);
        localStorage.setItem(LANG_SET_KEY, "true");
      } catch (e) {
        console.warn("Failed to set language preference:", e);
      }
    }
    setIsInitialLangSet(true);
  };

  const completeLanguageSelection = (lang: Language) => {
    setLanguage(lang);
  };

  const t = (key: TranslationKey, params?: Record<string, string | number>): string => {
    const template = TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params[name];
      return value === undefined ? placeholder : String(value);
    });
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isInitialLangSet, completeLanguageSelection }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
