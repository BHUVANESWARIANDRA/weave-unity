import { useState } from "react";
import { Mic, MicOff, HelpCircle } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSpeechRecognition, useSpeech } from "@/hooks/use-speech";
import { useAccessibility } from "@/context/accessibility-context";
import { useLanguage } from "@/context/language-context";
import type { TranslationKey } from "@/lib/translations";
import { cn } from "@/lib/utils";

/** route -> phrases in en/te/hi that should open it */
const COMMANDS: { to: string; labelKey: TranslationKey; phrases: string[] }[] = [
  {
    to: "/dashboard",
    labelKey: "dashboard",
    phrases: [
      "open dashboard", "dashboard", "go to dashboard", "home",
      "డాష్‌బోర్డ్", "డాష్ బోర్డ్", "డాష్‌బోర్డ్ తెరవండి",
      "डैशबोर्ड", "डैशबोर्ड खोलो",
    ],
  },
  {
    to: "/production",
    labelKey: "myWorkOrders",
    phrases: [
      "show my work", "my work", "my work orders", "work orders", "production", "open production",
      "నా పని", "నా పని చూపించు", "పని ఆర్డర్", "ఉత్పత్తి",
      "मेरा काम", "मेरा काम दिखाओ", "कार्य आदेश", "उत्पादन",
    ],
  },
  {
    to: "/raw-materials",
    labelKey: "rawMaterials",
    phrases: [
      "show yarn stock", "yarn stock", "stock", "raw materials", "open stock",
      "నూలు నిల్వ", "నూలు నిల్వ చూపించు", "ముడి సరుకులు",
      "धागे का स्टॉक", "धागे का स्टॉक दिखाओ", "स्टॉक", "कच्चा माल",
    ],
  },
  {
    to: "/yarn-distributions",
    labelKey: "yarnDistribution",
    phrases: [
      "yarn distribution", "open distribution", "distribute yarn",
      "నూలు పంపిణీ", "धागा वितरण",
    ],
  },
  {
    to: "/payments",
    labelKey: "payments",
    phrases: [
      "open payments", "payments", "my payments", "show payments", "earnings",
      "చెల్లింపులు", "చెల్లింపులు తెరవండి", "నా చెల్లింపులు",
      "भुगतान", "भुगतान खोलो", "मेरे भुगतान",
    ],
  },
  {
    to: "/schemes",
    labelKey: "governmentSchemes",
    phrases: [
      "show my schemes", "my schemes", "schemes", "government schemes", "open schemes",
      "నా పథకాలు", "నా పథకాలు చూపించు", "పథకాలు", "ప్రభుత్వ పథకాలు",
      "मेरी योजनाएं", "मेरी योजनाएं दिखाओ", "योजनाएं", "सरकारी योजनाएं",
    ],
  },
  {
    to: "/finished-products",
    labelKey: "finishedProducts",
    phrases: [
      "finished products", "my products", "products",
      "పూర్తయిన ఉత్పత్తులు", "ఉత్పత్తులు",
      "तैयार उत्पाद", "उत्पाद",
    ],
  },
  {
    to: "/notifications",
    labelKey: "notifications",
    phrases: [
      "notifications", "open notifications", "alerts",
      "నోటిఫికేషన్లు", "సూచనలు",
      "सूचनाएं", "सूचनाएं खोलो",
    ],
  },
  {
    to: "/reports",
    labelKey: "reports",
    phrases: [
      "reports", "open reports", "analytics",
      "నివేదికలు", "रिपोर्ट",
    ],
  },
  {
    to: "/weavers",
    labelKey: "userManagement",
    phrases: [
      "weavers", "manage weavers", "open weavers",
      "నేత కార్మికులు", "बुनकर",
    ],
  },
  {
    to: "/settings",
    labelKey: "settings",
    phrases: [
      "settings", "open settings", "accessibility",
      "సెట్టింగ్‌లు", "सेटिंग्स",
    ],
  },
  { to: "/login", labelKey: "login", phrases: ["sign in", "login", "లాగిన్"] },
  { to: "/register", labelKey: "register", phrases: ["register", "create account", "నమోదు"] },
];

/** Words that must never be executed by voice. */
const SENSITIVE = [
  "delete", "remove", "approve", "reject", "pay", "pay now", "make payment", "record payment",
  "payment now", "cancel order", "cancel",
  "తొలగించు", "ఆమోదించు", "తిరస్కరించు", "చెల్లించు", "రద్దు",
  "हटाओ", "मंजूर", "अस्वीकार", "भुगतान करो", "रद्द",
];

function normalize(s: string) {
  return s.toLowerCase().replace(/[.,!?।]/g, " ").replace(/\s+/g, " ").trim();
}

function hasSensitiveAction(text: string): boolean {
  return SENSITIVE.some((phrase) => {
    const normalized = normalize(phrase);
    if (/[^\u0000-\u007f]/.test(normalized)) return text.includes(normalized);
    return (` ${text} `).includes(` ${normalized} `);
  });
}

export function VoiceAssistant({ allowedRoutes = [] }: { allowedRoutes?: string[] }) {
  const { t } = useLanguage();
  const { voiceEnabled, readAloudEnabled } = useAccessibility();
  const navigate = useNavigate();
  const { supported, listening, listen, stop } = useSpeechRecognition();
  const { speak } = useSpeech();
  const [helpOpen, setHelpOpen] = useState(false);
  const [pending, setPending] = useState<{ to: string; label: string } | null>(null);

  if (!voiceEnabled) return null;

  function handle(rawAlternatives: string) {
    const alts = rawAlternatives.split(" | ").map(normalize).filter(Boolean);
    if (alts.length === 0) return;

    if (alts.some(hasSensitiveAction)) {
      toast.warning(t("voiceSensitive"));
      if (readAloudEnabled) speak(t("voiceSensitive"));
      return;
    }

    let best: { to: string; labelKey: TranslationKey; score: number } | null = null;
    for (const cmd of COMMANDS) {
      if (!allowedRoutes.includes(cmd.to)) continue;
      for (const phrase of cmd.phrases) {
        const p = normalize(phrase);
        for (const a of alts) {
          if (a.includes(p) || p.includes(a)) {
            const score = p.length;
            if (!best || score > best.score) best = { to: cmd.to, labelKey: cmd.labelKey, score };
          }
        }
      }
    }

    if (!best) {
      toast.error(`${t("voiceNotUnderstood")} (${alts[0]})`);
      return;
    }
    setPending({ to: best.to, label: t(best.labelKey) });
  }

  function confirmNav() {
    if (!pending) return;
    const to = pending.to;
    setPending(null);
    navigate({ to });
  }

  return (
    <>
      <div className="fixed bottom-5 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="h-9 w-9 rounded-full shadow"
          aria-label={t("voiceHelp")}
          onClick={() => setHelpOpen(true)}
        >
          <HelpCircle className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="lg"
          aria-label={listening ? t("voiceListening") : t("voiceSpeakCommand")}
          aria-pressed={listening}
          onClick={() => {
            if (!supported) {
              toast.info(t("voiceUnsupported"));
              return;
            }
            if (listening) stop();
            else if (!listen(handle)) toast.info(t("voiceUnsupported"));
          }}
          className={cn(
            "h-14 w-14 rounded-full shadow-lg",
            listening
              ? "bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)] animate-pulse"
              : "bg-primary text-primary-foreground",
          )}
        >
          {supported ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
        </Button>
      </div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("voiceTitle")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t("voiceHelp")}</p>
          {!supported && <p className="text-sm text-destructive">{t("voiceUnsupported")}</p>}
          <DialogFooter>
            <Button onClick={() => setHelpOpen(false)}>{t("cancel")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("voiceConfirmTitle")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            {t("voiceConfirmNavigation").replace("{page}", pending?.label ?? "")}
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPending(null)}>
              {t("cancel")}
            </Button>
            <Button onClick={confirmNav}>{t("confirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
