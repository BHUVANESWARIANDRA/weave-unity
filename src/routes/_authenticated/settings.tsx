import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Globe, Eye, Volume2, Mic, Sparkles, ShieldCheck, Sun, Moon, Type } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/context/language-context";
import { useAccessibility, type TextSize } from "@/context/accessibility-context";
import { LanguageSelector } from "@/components/language-selector";
import { WeaverIdCard } from "@/components/weaver-id-card";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — WeaveTrack" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const { t, language, setLanguage } = useLanguage();
  const {
    simpleMode, setSimpleMode,
    textSize, setTextSize,
    highContrast, setHighContrast,
    voiceEnabled, setVoiceEnabled,
    readAloudEnabled, setReadAloudEnabled
  } = useAccessibility();

  const [form, setForm] = useState({ full_name: "", society_name: "", phone: "", village: "" });
  const [weaverData, setWeaverData] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name, society_name, phone").eq("id", user.id).maybeSingle()
      .then(({ data }) => data && setForm((f) => ({ ...f, full_name: data.full_name || "", society_name: data.society_name || "", phone: data.phone || "" })));

    if (role === "weaver") {
      supabase.from("weavers").select("*").eq("user_id", user.id).maybeSingle()
        .then(({ data }) => {
          if (data) setWeaverData(data);
        });
    }
  }, [user, role]);

  async function save() {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name,
      society_name: form.society_name,
      phone: form.phone,
    }).eq("id", user.id);

    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(language === "te" ? "ప్రొఫైల్ నవీకరించబడింది!" : "Profile updated successfully!");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("settings")}
        description={language === "te" ? "మీ ఖాతా మరియు ప్రాధాన్యతలను నిర్వహించండి." : "Manage your account, language and accessibility settings."}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Language & Accessibility Settings Card */}
        <Card className="border-blue-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2 text-blue-950">
              <Globe className="h-5 w-5 text-blue-700" />
              {t("languageSettings")} & {language === "te" ? "యాక్సెసిబిలిటీ" : "Accessibility"}
            </CardTitle>
            <CardDescription>
              Customise language, text size and accessibility options for ease of use.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Language Choice */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <Label className="font-bold text-slate-900 block">{t("selectLanguage")}</Label>
                <span className="text-xs text-slate-500">
                  {language === "te" ? "యాప్‌ని ఇంగ్లీష్ లేదా తెలుగులో ఉపయోగించండి" : "Choose English or Telugu"}
                </span>
              </div>
              <LanguageSelector />
            </div>

            {/* Simple Mode Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <Label className="font-bold text-slate-900 block flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-500" /> {t("simpleMode")}
                </Label>
                <span className="text-xs text-slate-500">
                  {language === "te" ? "పెద్ద బటన్‌లు మరియు సులువైన స్క్రీన్" : "Large buttons & clean UI for low-literacy users"}
                </span>
              </div>
              <Switch checked={simpleMode} onCheckedChange={setSimpleMode} />
            </div>

            {/* Text Size Selector */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <Label className="font-bold text-slate-900 block flex items-center gap-1.5">
                  <Type className="h-4 w-4 text-blue-700" /> {t("textSize")}
                </Label>
                <span className="text-xs text-slate-500">
                  {language === "te" ? "అక్షరాల పరిమాణం మార్చండి" : "Change font sizing across all screens"}
                </span>
              </div>
              <Select value={textSize} onValueChange={(v) => setTextSize(v as TextSize)}>
                <SelectTrigger className="w-36 text-xs font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">{t("normal")}</SelectItem>
                  <SelectItem value="large">{t("large")}</SelectItem>
                  <SelectItem value="extralarge">{t("extraLarge")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* High Contrast Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <Label className="font-bold text-slate-900 block flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-amber-600" /> {t("highContrast")}
                </Label>
                <span className="text-xs text-slate-500">
                  {language === "te" ? "అధిక కాంట్రాస్ట్ మరియు స్పష్టమైన ప్రదర్శన" : "Sharper black-and-yellow contrast UI"}
                </span>
              </div>
              <Switch checked={highContrast} onCheckedChange={setHighContrast} />
            </div>

            {/* Voice Assistant Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <Label className="font-bold text-slate-900 block flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-emerald-600" /> {t("voiceAssistant")} (🎤)
                </Label>
                <span className="text-xs text-slate-500">
                  {language === "te" ? "వాయిస్ కమాండ్స్ సపోర్ట్ (ఇంగ్లీష్ & తెలుగు)" : "Enable voice controls in English & Telugu"}
                </span>
              </div>
              <Switch checked={voiceEnabled} onCheckedChange={setVoiceEnabled} />
            </div>

            {/* Read Aloud Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <Label className="font-bold text-slate-900 block flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4 text-blue-600" /> {t("readAloud")} (🔊)
                </Label>
                <span className="text-xs text-slate-500">
                  {language === "te" ? "టెక్స్ట్-టు-స్పీచ్ బటన్‌లను చూపించు" : "Text-to-speech voice playback buttons"}
                </span>
              </div>
              <Switch checked={readAloudEnabled} onCheckedChange={setReadAloudEnabled} />
            </div>
          </CardContent>
        </Card>

        {/* Profile Card */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base font-bold">{t("myProfile")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5"><Label className="font-semibold">{t("email")}</Label><Input value={user?.email || ""} disabled /></div>
              <div className="space-y-1.5"><Label className="font-semibold">{t("fullName")}</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label className="font-semibold">{t("societyName")}</Label><Input value={form.society_name} onChange={(e) => setForm({ ...form, society_name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label className="font-semibold">{t("mobileNumber")}</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <Button onClick={save} disabled={saving} className="bg-blue-700 hover:bg-blue-800 text-white font-bold w-full">
                {saving ? "Saving…" : t("save")}
              </Button>
            </CardContent>
          </Card>

          {/* Weaver Digital ID Card Preview */}
          {weaverData && (
            <Card className="border-amber-200 bg-amber-50/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-amber-950 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-amber-600" /> {t("weaverIdPass")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <WeaverIdCard weaver={weaverData} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
