import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { Globe, CheckCircle2 } from "lucide-react";
import { WeaveMark } from "@/components/brand";

interface LanguageSelectionDialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const LanguageSelectionDialog: React.FC<LanguageSelectionDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const { language, setLanguage } = useLanguage();

  const handleSelect = (lang: "en" | "te") => {
    setLanguage(lang);
    if (onOpenChange) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6 sm:p-8 text-center bg-white border-2 border-blue-100 shadow-2xl rounded-2xl">
        <DialogHeader className="space-y-3 flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-700 text-white shadow-lg">
            <WeaveMark className="h-9 w-9" />
          </div>
          <DialogTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight text-blue-950">
            Welcome to WeaveTrack
          </DialogTitle>
          <div className="text-lg font-bold text-amber-600">
            వీవ్ట్రాక్‌కు స్వాగతం
          </div>
          <DialogDescription className="text-sm text-slate-600 font-medium pt-1">
            Please select your preferred language to continue
            <br />
            <span className="text-xs text-slate-500 font-normal">
              కొనసాగించడానికి దయచేసి మీ ప్రాధాన్య భాషను ఎంచుకోండి
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 pt-6 pb-2">
          <Button
            type="button"
            size="lg"
            onClick={() => handleSelect("en")}
            className={`h-20 text-lg font-bold flex items-center justify-between px-6 border-2 transition-all rounded-xl shadow-md ${
              language === "en"
                ? "bg-blue-700 text-white border-blue-900 ring-4 ring-blue-200"
                : "bg-slate-50 hover:bg-blue-50 text-slate-900 border-slate-200 hover:border-blue-400"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">🇬🇧</span>
              <div className="text-left">
                <div className="text-lg font-bold">English</div>
                <div className="text-xs font-normal opacity-80">Use app in English</div>
              </div>
            </div>
            {language === "en" && <CheckCircle2 className="h-6 w-6 text-amber-400" />}
          </Button>

          <Button
            type="button"
            size="lg"
            onClick={() => handleSelect("te")}
            className={`h-20 text-lg font-bold flex items-center justify-between px-6 border-2 transition-all rounded-xl shadow-md ${
              language === "te"
                ? "bg-blue-700 text-white border-blue-900 ring-4 ring-blue-200"
                : "bg-slate-50 hover:bg-blue-50 text-slate-900 border-slate-200 hover:border-blue-400"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">🇮🇳</span>
              <div className="text-left">
                <div className="text-xl font-bold font-serif">తెలుగు</div>
                <div className="text-xs font-normal opacity-80">తెలుగులో యాప్‌ని ఉపయోగించండి</div>
              </div>
            </div>
            {language === "te" && <CheckCircle2 className="h-6 w-6 text-amber-400" />}
          </Button>
        </div>

        <p className="text-xs text-slate-400 pt-2">
          You can change your language preference anytime in Settings.
        </p>
      </DialogContent>
    </Dialog>
  );
};
