import { useRef } from "react";
import { ShieldCheck, QrCode, Phone, MapPin, Download, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WeaveMark } from "@/components/brand";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";

interface WeaverIdCardProps {
  weaver: {
    id: string;
    code: string;
    full_name: string;
    phone?: string | null;
    address?: string | null;
    village?: string | null;
    district?: string | null;
    society_name?: string | null;
    active?: boolean;
    loom_type?: string | null;
    avatar_url?: string | null;
  };
  societyName?: string;
}

export function WeaverIdCard({ weaver, societyName = "Mangalagiri Cotton Handloom Weaver Society" }: WeaverIdCardProps) {
  const { t, language } = useLanguage();
  const cardRef = useRef<HTMLDivElement>(null);
  const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(weaver.code || weaver.id)}`;

  function handlePrint() {
    window.print();
  }

  const passText = `${weaver.full_name}, ${t("weaverId")}: ${weaver.code}, ${t("village")}: ${weaver.address || "Mangalagiri"}.`;

  return (
    <div className="space-y-3">
      <Card ref={cardRef} className="overflow-hidden border-2 border-blue-200 shadow-xl">
        <div className="bg-gradient-to-r from-blue-900 via-blue-700 to-amber-600 p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <WeaveMark className="h-6 w-6 text-white" />
              <span className="font-extrabold text-xs sm:text-sm tracking-wide">
                WEAVETRACK DIGITAL ID
              </span>
            </div>
            <div className="flex items-center gap-1">
              <ReadAloudButton text={passText} className="text-white hover:bg-white/10" />
              <Badge className="bg-white/20 text-white border-0 text-[10px] uppercase font-mono">
                Verified
              </Badge>
            </div>
          </div>
          <p className="text-[11px] text-blue-100 mt-1 font-medium truncate">
            {weaver.society_name || societyName}
          </p>
        </div>

        <CardContent className="p-5 space-y-4 bg-white">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 border-2 border-blue-200 text-blue-900 font-extrabold text-xl overflow-hidden shadow-inner">
              {weaver.avatar_url ? (
                <img src={weaver.avatar_url} alt={weaver.full_name} className="h-full w-full object-cover" />
              ) : (
                weaver.full_name.slice(0, 2).toUpperCase()
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider">
                {t("roleWeaver")}
              </div>
              <div className="text-base font-extrabold text-slate-900 truncate">
                {weaver.full_name}
              </div>

              <div className="flex items-center gap-2 text-xs flex-wrap">
                <span className="font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                  {weaver.code || "WVR-" + weaver.id.slice(0, 6)}
                </span>
                <Badge variant="outline" className="text-[10px] font-semibold text-slate-700">
                  {weaver.loom_type || "Pit Loom (పొంది మగ్గం)"}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center p-2 bg-slate-50 rounded-xl border border-slate-200 shrink-0 shadow-sm">
              <img
                src={qrDataUrl}
                alt={`QR Code for ${weaver.code}`}
                className="h-16 w-16 object-contain rounded"
                loading="lazy"
              />
              <span className="text-[8px] font-mono text-slate-500 mt-1 font-bold">VERIFIED QR</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t text-slate-600">
            <div className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-blue-700 shrink-0" />
              <span className="truncate">{weaver.phone || "No phone listed"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-blue-700 shrink-0" />
              <span className="truncate">{weaver.address || weaver.village || "Mangalagiri Cluster"}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t text-[11px]">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Active Member (యాక్టివ్ మెంబర్)
            </span>
            <span className="text-slate-400 font-mono text-[10px]">Cooperative Card</span>
          </div>
        </CardContent>
      </Card>

      <Button onClick={handlePrint} variant="outline" className="w-full text-xs font-bold gap-2 border-blue-200 text-blue-900">
        <Download className="h-4 w-4" /> {language === "te" ? "డిజిటల్ పాస్ ప్రింట్ / ప్రివ్యూ" : "Print / Save Pass"}
      </Button>
    </div>
  );
}
