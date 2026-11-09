import React, { useState, useEffect } from "react";
import { Volume2, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speakText, stopSpeech, isSpeaking } from "@/lib/read-aloud";
import { useLanguage } from "@/context/language-context";
import { useAccessibility } from "@/context/accessibility-context";

interface ReadAloudButtonProps {
  text: string;
  className?: string;
  size?: "sm" | "default" | "lg" | "icon";
  variant?: "outline" | "ghost" | "secondary" | "default";
}

export const ReadAloudButton: React.FC<ReadAloudButtonProps> = ({
  text,
  className = "",
  size = "sm",
  variant = "ghost",
}) => {
  const { language, t } = useLanguage();
  const { readAloudEnabled } = useAccessibility();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  if (!readAloudEnabled) return null;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
    } else {
      const ok = speakText(text, language, () => setSpeaking(false));
      if (ok) setSpeaking(true);
    }
  };

  return (
    <Button
      type="button"
      variant={speaking ? "destructive" : variant}
      size={size}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1.5 font-medium transition-all ${className}`}
      title={speaking ? t("stopReading") : t("readAloud")}
      aria-label={speaking ? t("stopReading") : t("readAloud")}
    >
      {speaking ? (
        <>
          <Square className="h-3.5 w-3.5 fill-current animate-pulse text-red-100" />
          <span className="text-xs">{t("stopReading")}</span>
        </>
      ) : (
        <>
          <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="text-xs text-blue-700 dark:text-blue-300 hidden sm:inline">{t("readAloud")}</span>
        </>
      )}
    </Button>
  );
};
