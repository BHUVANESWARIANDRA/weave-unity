import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { 
  ShieldCheck, ArrowRight, Sparkles, Phone, Mail, Lock, UserPlus, Eye, Layers, Compass
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { WeaveMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/context/language-context";
import { LanguageSelector } from "@/components/language-selector";
import { LanguageSelectionDialog } from "@/components/language-selection-dialog";
import { VoiceAssistant } from "@/components/voice-assistant";
import { ReadAloudButton } from "@/components/read-aloud-button";
import handloomArtisanImg from "@/assets/traditional-handloom-artisan.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WeaveTrack — Cotton Handloom Weaver Management System" },
      {
        name: "description",
        content: "Traditional cotton handloom cooperative management system for weavers, society officers, and government monitoring.",
      },
    ],
  }),
  component: PublicLandingPage,
});

// Pure Cotton Handloom Products from Cooperative Societies
const COTTON_HANDLOOM_PRODUCTS = [
  {
    id: "cp1",
    titleKey: "cottonSarees" as const,
    descKey: "cottonSareesDesc" as const,
    badge: "100% Pure Cotton",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
    fallbackImage: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
    alt: "Traditional Mangalagiri cotton handloom saree",
    weavingType: "Pit Loom Handwoven",
    cluster: "Mangalagiri Cluster",
  },
  {
    id: "cp2",
    titleKey: "cottonPanchalu" as const,
    descKey: "cottonPanchaluDesc" as const,
    badge: "Handwoven Cotton Textile",
    image: "https://images.unsplash.com/photo-1600121848594-d8644e57abab?auto=format&fit=crop&w=800&q=80",
    fallbackImage: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
    alt: "Handwoven traditional cotton Panchalu dhoti cloth",
    weavingType: "Frame Loom Double-Warp",
    cluster: "Chirala Cluster",
  },
];

export function PublicLandingPage() {
  const navigate = useNavigate();
  const { t, language, isInitialLangSet } = useLanguage();
  const [session, setSession] = useState<any>(null);
  const [showLangDialog, setShowLangDialog] = useState(!isInitialLangSet);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <LanguageSelectionDialog open={showLangDialog} onOpenChange={setShowLangDialog} />

      {/* Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md">
              <WeaveMark className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-blue-950">
                {t("appName")}
              </span>
              <span className="hidden sm:inline text-sm text-slate-500 ml-2.5 border-l border-slate-200 pl-2.5 font-medium">
                {t("tagline")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <VoiceAssistant allowedRoutes={["/login", "/register"]} />
            <LanguageSelector />

            {session ? (
              <Button
                onClick={() => navigate({ to: "/dashboard" })}
                className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm h-11 px-4 shadow-sm"
              >
                {t("dashboard")} <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Button
                  onClick={() => navigate({ to: "/login" })}
                  variant="outline"
                  className="text-sm sm:text-base font-bold border-blue-200 text-blue-900 h-11 px-4 hover:bg-blue-50"
                >
                  <Lock className="mr-1.5 h-4 w-4" /> {t("login")}
                </Button>
                <Button
                  onClick={() => navigate({ to: "/register" })}
                  className="hidden sm:flex bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm sm:text-base h-11 px-4 shadow-sm"
                >
                  <UserPlus className="mr-1.5 h-4 w-4" /> {t("register")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Authentic Traditional Indian Cotton Handloom Weaving Theme */}
      <section className="relative overflow-hidden bg-slate-950 text-white py-16 sm:py-24">
        {/* Layer 1: High-Resolution Authentic Handloom Machine & Artisan Background Visual */}
        <div 
          className="absolute inset-0 bg-cover bg-center sm:bg-[center_top] bg-no-repeat scale-100 transform transition-transform duration-1000"
          style={{
            backgroundImage: `url('${handloomArtisanImg}')`,
          }}
          aria-hidden="true"
        />

        {/* Layer 2: Traditional Cotton Yarn & Warp Thread Weaving Grid Texture */}
        <div 
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: `
              repeating-linear-gradient(0deg, #FDE68A 0px, #FDE68A 1px, transparent 1px, transparent 12px),
              repeating-linear-gradient(90deg, #FDE68A 0px, #FDE68A 1px, transparent 1px, transparent 12px)
            `,
          }}
          aria-hidden="true"
        />

        {/* Layer 3: Subtle Navy Blue & Golden Radial Overlay ensuring clear visual visibility + readable text */}
        <div 
          className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-blue-950/85 to-slate-950/65 lg:to-blue-950/40 pointer-events-none" 
          aria-hidden="true" 
        />
        <div 
          className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />
        <div 
          className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        {/* Hero Content Container */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            {/* Top Cooperative Heritage Badge */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge className="bg-amber-400/25 text-amber-300 border border-amber-400/50 px-3.5 py-1.5 text-xs sm:text-sm font-bold tracking-wide shadow-sm">
                <Sparkles className="mr-1.5 h-4 w-4 text-amber-400" /> Cotton Handloom Cooperative System • చేనేత సమగ్ర వ్యవస్థ
              </Badge>
              <ReadAloudButton
                text={`${t("appName")}, ${t("appNameTelugu")}. ${t("tagline")}. ${t("taglineTelugu")}. ${t("appDesc")}`}
                className="text-white hover:bg-white/10"
              />
            </div>

            {/* Main App Title & Telugu Heading */}
            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white drop-shadow-sm">
                {t("appName")}
                <span className="block text-2xl sm:text-4xl lg:text-5xl text-amber-400 font-serif font-bold mt-2 drop-shadow">
                  {t("appNameTelugu")}
                </span>
              </h1>
              <p className="text-xl sm:text-2xl font-bold text-blue-100 leading-snug drop-shadow-sm">
                {t("tagline")}
                <span className="block text-base sm:text-lg text-amber-200 font-normal mt-1.5">
                  {t("taglineTelugu")}
                </span>
              </p>
            </div>

            {/* Descriptive Overview */}
            <p className="text-base sm:text-lg text-slate-100 max-w-2xl leading-relaxed font-normal bg-slate-950/40 p-4 rounded-xl border border-white/10 backdrop-blur-sm">
              "{t("appDesc")}"
            </p>

            {/* Key Feature Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs sm:text-sm text-slate-200 font-medium">
              <div className="flex items-center gap-2 bg-slate-950/60 backdrop-blur-sm rounded-lg p-2.5 border border-white/15">
                <span className="text-amber-400 text-base">🧵</span>
                <span className="font-semibold">NHDC Yarn Tracking</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-950/60 backdrop-blur-sm rounded-lg p-2.5 border border-white/15">
                <span className="text-amber-400 text-base">⚖️</span>
                <span className="font-semibold">Fair Weaver Wages</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-950/60 backdrop-blur-sm rounded-lg p-2.5 border border-white/15 col-span-2 sm:col-span-1">
                <span className="text-amber-400 text-base">🏛️</span>
                <span className="font-semibold">Govt Welfare Schemes</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 pt-4">
              <Button
                size="lg"
                onClick={() => navigate({ to: "/login" })}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-7 h-13 text-base shadow-xl rounded-xl cursor-pointer"
              >
                <Lock className="mr-2 h-5 w-5" /> {t("login")}
              </Button>
              <Button
                size="lg"
                onClick={() => navigate({ to: "/register" })}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-7 h-13 text-base shadow-xl rounded-xl border border-blue-400/40 cursor-pointer"
              >
                <UserPlus className="mr-2 h-5 w-5" /> {t("register")}
              </Button>
              <a href="#handloom-products">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-amber-300/40 text-amber-200 bg-white/10 hover:bg-white/20 font-bold px-6 h-13 text-base rounded-xl backdrop-blur cursor-pointer"
                >
                  <Compass className="mr-2 h-5 w-5 text-amber-300" /> {t("exploreHandloom")}
                </Button>
              </a>
            </div>
          </div>

          {/* Right Column: Handloom Weaving Visual & Women Weavers Supporting Heritage */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-amber-400/70 bg-slate-900 group">
              <img
                src={handloomArtisanImg}
                alt="Traditional Indian woman artisan weaving on a wooden handloom machine with cotton threads"
                className="w-full h-84 sm:h-96 object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent flex flex-col justify-end p-5">
                <div className="text-white space-y-1.5">
                  <Badge className="bg-amber-500 text-slate-950 font-extrabold text-[12px] px-3 py-1 shadow">
                    🏛️ ANDHRA HANDLOOM HERITAGE
                  </Badge>
                  <div className="font-extrabold text-lg sm:text-xl leading-tight">
                    Traditional Wooden Pit & Frame Looms
                  </div>
                  <p className="text-xs sm:text-sm text-amber-200 font-medium">
                    Supporting Women Artisans & Master Weavers • Mangalagiri & Andhra Clusters
                  </p>
                </div>
              </div>
            </div>

            {/* Authentic Cluster Badges */}
            <div className="flex items-center justify-between bg-blue-900/60 backdrop-blur-md rounded-xl p-3 border border-amber-400/30 text-xs sm:text-sm text-amber-100">
              <span className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Pure Cotton Certified
              </span>
              <span className="text-slate-300">•</span>
              <span>NHDC Subsidized</span>
              <span className="text-slate-300">•</span>
              <span>Direct Bank Wages</span>
            </div>
          </div>
        </div>

        {/* Traditional Indian Decorative Border Motif (Kanchi / Mangalagiri Weave Border Style) */}
        <div className="absolute bottom-0 left-0 right-0 h-3 bg-[repeating-linear-gradient(45deg,#F59E0B_0px,#F59E0B_8px,#1E3A8A_8px,#1E3A8A_16px,#FDE68A_16px,#FDE68A_24px,#0F172A_24px,#0F172A_32px)] opacity-85 shadow-md" />
      </section>

      {/* Informational Section: Pure Cotton Handloom Products */}
      <section id="handloom-products" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <Badge className="bg-blue-100 text-blue-900 border-blue-200 font-bold px-3 py-1 text-xs sm:text-sm">
            COOPERATIVE HANDLOOM PRODUCTS
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
            Our Handloom Products
            <span className="block text-xl sm:text-2xl text-amber-600 font-serif font-bold mt-1">
              మా సహకార చేనేత ఉత్పత్తులు
            </span>
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Authentic pure cotton fabrics and traditional handwoven garments produced by registered cooperative weavers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto gap-8">
          {COTTON_HANDLOOM_PRODUCTS.map((prod) => (
            <Card key={prod.id} className="overflow-hidden border-2 border-slate-200 hover:border-blue-400 transition-all shadow-md hover:shadow-xl bg-white rounded-2xl flex flex-col justify-between">
              <div>
                <div className="relative h-64 bg-slate-100 overflow-hidden group">
                  <img
                    src={prod.image}
                    alt={prod.alt}
                    onError={(e) => {
                      e.currentTarget.src = prod.fallbackImage;
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <Badge className="absolute top-3.5 left-3.5 bg-blue-900 text-white font-bold text-xs px-2.5 py-1 shadow-md">
                    {prod.badge}
                  </Badge>
                  <div className="absolute bottom-3 right-3 bg-slate-950/80 backdrop-blur text-white text-[11px] font-semibold px-2.5 py-1 rounded-md">
                    {prod.cluster}
                  </div>
                </div>
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xl sm:text-2xl">
                      {t(prod.titleKey)}
                    </h3>
                    <ReadAloudButton text={`${t(prod.titleKey)}. ${t(prod.descKey)}`} />
                  </div>
                  <div className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded inline-block">
                    {prod.weavingType}
                  </div>
                  <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
                    {t(prod.descKey)}
                  </p>
                </CardContent>
              </div>

              <div className="p-6 pt-0">
                <Button
                  onClick={() => setSelectedProduct(prod)}
                  variant="outline"
                  className="w-full font-bold text-[15px] h-11 border-blue-200 text-blue-900 hover:bg-blue-50 cursor-pointer"
                >
                  <Eye className="mr-1.5 h-4 w-4" /> {t("view")} Product Details
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Product Detail Dialog */}
      {selectedProduct && (
        <Dialog open={!!selectedProduct} onOpenChange={() => setSelectedProduct(null)}>
          <DialogContent className="max-w-lg p-6 bg-white rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold text-slate-950">
                {t(selectedProduct.titleKey)}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="relative rounded-xl overflow-hidden border border-slate-200 h-56">
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.alt}
                  onError={(e) => {
                    e.currentTarget.src = selectedProduct.fallbackImage;
                  }}
                  className="w-full h-full object-cover"
                />
                <Badge className="absolute top-3 left-3 bg-blue-900 text-white font-bold text-xs">
                  {selectedProduct.badge}
                </Badge>
              </div>
              <p className="text-base text-slate-700 leading-relaxed">{t(selectedProduct.descKey)}</p>
              
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 font-semibold block">Weaving Technique:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedProduct.weavingType}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">Origin Cluster:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedProduct.cluster}</span>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 text-sm text-blue-950 space-y-1">
                <p className="font-bold text-base flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-blue-700" /> Cotton Handloom Cooperative Society
                </p>
                <p className="text-xs sm:text-sm text-slate-600">Produced by registered cooperative weavers under official NHDC yarn standards.</p>
              </div>
              <Button onClick={() => navigate({ to: "/login" })} className="w-full h-12 bg-blue-700 hover:bg-blue-800 text-white font-bold text-base cursor-pointer">
                {t("login")} to View Cooperative Workspace
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-14 border-t border-slate-800 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white font-extrabold text-lg">
              <WeaveMark className="h-6 w-6 text-amber-400" /> {t("appName")}
            </div>
            <p className="text-slate-400 leading-relaxed text-sm">
              {t("appDesc")}
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold text-base mb-3.5">Language / భాష</h4>
            <div className="space-y-2">
              <LanguageSelector />
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold text-base mb-3.5">Support & Helpdesk</h4>
            <div className="space-y-2.5 text-slate-400 text-sm">
              <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-amber-400" /> 1800-425-WEAVE (Toll Free)</p>
              <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-amber-400" /> support@weavetrack.coop</p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-slate-900 text-center text-slate-500 text-xs sm:text-sm">
          © {new Date().getFullYear()} {t("appName")} • Cotton Handloom Weaver Management System. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
