import { ShieldCheck, Sparkles, Users, BookOpen, Eye } from "lucide-react";
import handloomArtisanImg from "@/assets/traditional-handloom-artisan.jpg";

export function WeaveMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M3 6h18M3 12h18M3 18h18" />
      <path d="M6 3v18M12 3v18M18 3v18" strokeOpacity="0.5" />
    </svg>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

/**
 * Authentic photographic visual of a traditional Indian woman artisan
 * weaving fine cotton fabric on a wooden handloom in Andhra Pradesh.
 */
export function NamaskaramWomanVisual({ className = "w-full max-w-sm" }: { className?: string }) {
  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      <div className="relative w-full overflow-hidden rounded-2xl border-2 border-amber-400/60 shadow-2xl bg-slate-900 group">
        <img
          src={handloomArtisanImg}
          alt="Traditional Indian woman artisan weaving cotton fabric on a wooden handloom in Andhra Pradesh"
          className="w-full h-72 object-cover object-center group-hover:scale-105 transition-transform duration-700"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent flex flex-col justify-end p-4 text-white">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-extrabold shadow">
              🙏 నమస్కారం • Namaskaram
            </div>
            <p className="text-xs text-amber-200 font-medium">
              Mangalagiri Cotton Handloom Community
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Backwards-compatible export alias
export const NamaskaramWomanIllustration = NamaskaramWomanVisual;

const ROLE_CARDS = [
  { icon: "🧵", label: "Weaver", sub: "నేత కార్మికుడు", color: "bg-amber-500/20 border-amber-400/40" },
  { icon: "🏢", label: "Society Officer", sub: "సొసైటీ అధికారి", color: "bg-blue-400/20 border-blue-300/40" },
  { icon: "🏛️", label: "Government Officer", sub: "ప్రభుత్వ అధికారి", color: "bg-emerald-400/20 border-emerald-300/40" },
  { icon: "⚙️", label: "Admin", sub: "అడ్మిన్", color: "bg-purple-400/20 border-purple-300/40" },
];

export function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between bg-[linear-gradient(150deg,#1e3a8a_0%,#0f172a_60%,#1a0a2e_100%)] text-white p-10">
      {/* Logo */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/30 backdrop-blur shadow-lg">
          <WeaveMark className="h-6 w-6" />
        </div>
        <div>
          <div className="text-xl font-extrabold tracking-tight">WeaveTrack</div>
          <div className="text-[11px] text-amber-300 font-semibold tracking-wide uppercase">Cotton Handloom Cooperative System</div>
        </div>
      </div>

      {/* Hero Image */}
      <div className="relative z-10 my-6">
        <NamaskaramWomanVisual className="w-full" />
      </div>

      {/* Welcome Text */}
      <div className="relative z-10 space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold leading-snug tracking-tight">
            నమస్కారం! Welcome<span className="text-amber-400">.</span>
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-blue-100/80 max-w-xs">
            Digital management system for Andhra Pradesh cotton handloom cooperatives.
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid grid-cols-2 gap-2">
          {ROLE_CARDS.map((r) => (
            <div
              key={r.label}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${r.color} backdrop-blur-sm`}
            >
              <span className="text-base">{r.icon}</span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate">{r.label}</div>
                <div className="text-[10px] text-white/60 truncate">{r.sub}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-bold pt-1">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Secure • Role-based Access • RLS Protected</span>
        </div>
      </div>

      {/* Background decorations */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: "repeating-linear-gradient(90deg,#fff 0 1px,transparent 1px 20px),repeating-linear-gradient(0deg,#fff 0 1px,transparent 1px 20px)" }} />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full"
        style={{ background: "radial-gradient(closest-side,#f59e0b 0%,transparent 70%)", opacity: 0.2 }} />
      <div aria-hidden className="pointer-events-none absolute top-1/3 -left-16 h-48 w-48 rounded-full"
        style={{ background: "radial-gradient(closest-side,#3b82f6 0%,transparent 70%)", opacity: 0.15 }} />
    </div>
  );
}
