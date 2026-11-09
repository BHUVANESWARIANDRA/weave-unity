import React from "react";
import { useLanguage } from "@/context/language-context";
import { Button } from "@/components/ui/button";
import { Globe } from "lucide-react";

export const LanguageSelector: React.FC<{ variant?: "outline" | "ghost" | "default" }> = ({
  variant = "outline",
}) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
      <Button
        type="button"
        size="sm"
        variant={language === "en" ? "default" : "ghost"}
        onClick={() => setLanguage("en")}
        className={`h-8 px-3 text-xs font-bold transition-all ${
          language === "en"
            ? "bg-blue-700 text-white shadow-sm"
            : "text-slate-700 dark:text-slate-300 hover:text-blue-700"
        }`}
      >
        🇬🇧 English
      </Button>
      <Button
        type="button"
        size="sm"
        variant={language === "te" ? "default" : "ghost"}
        onClick={() => setLanguage("te")}
        className={`h-8 px-3 text-xs font-bold transition-all ${
          language === "te"
            ? "bg-blue-700 text-white shadow-sm"
            : "text-slate-700 dark:text-slate-300 hover:text-blue-700"
        }`}
      >
        🇮🇳 తెలుగు
      </Button>
    </div>
  );
};
