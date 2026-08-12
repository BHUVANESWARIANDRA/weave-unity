import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/use-speech";
import { useI18n } from "@/lib/i18n";

/** Read-aloud button with a Stop control. Hidden when the user turns it off. */
export function ReadAloud({
  text,
  className,
  size = "sm",
}: {
  text: string;
  className?: string;
  size?: "sm" | "default" | "lg";
}) {
  const { t, prefs } = useI18n();
  const { supported, speaking, speak, stop } = useSpeech();

  if (!prefs.readAloud || !supported) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      className={className}
      aria-label={speaking ? t("voice.stopReading") : t("voice.readAloud")}
      onClick={() => (speaking ? stop() : speak(text))}
    >
      {speaking ? (
        <>
          <VolumeX className="mr-1.5 h-4 w-4" />
          {t("common.stop")}
        </>
      ) : (
        <>
          <Volume2 className="mr-1.5 h-4 w-4" />
          {t("voice.readAloud")}
        </>
      )}
    </Button>
  );
}
