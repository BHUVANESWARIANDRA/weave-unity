import { ShieldCheck } from "lucide-react";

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
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.6 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

export function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between bg-[linear-gradient(135deg,var(--brand)_0%,oklch(0.42_0.19_260)_100%)] text-brand-foreground p-12">
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
          <WeaveMark />
        </div>
        <div>
          <div className="text-lg font-semibold tracking-tight">WeaveTrack</div>
          <div className="text-xs text-white/70">Handloom Cooperative Suite</div>
        </div>
      </div>
      <div className="relative z-10 space-y-6">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight">
          Weave every thread of your production
          <span className="text-[color:var(--accent-orange)]">.</span>
        </h1>
        <p className="max-w-md text-base leading-relaxed text-white/80">
          From NHDC yarn receipt to weaver allocation, quality checks and final dispatch — one system for Society
          Officers, Weavers and Admins.
        </p>
        <ul className="space-y-3 pt-2 text-sm text-white/85">
          {["Track yarn stock and weaver allocations", "Monitor loom-level production in real time", "Dispatch, invoice and audit in one place"].map((t) => (
            <li key={t} className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[color:var(--accent-orange)]" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative z-10 flex items-center gap-2 text-xs text-white/60">
        <ShieldCheck className="h-4 w-4" /> Secure cooperative-grade access
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 14px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 14px)" }} />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full"
        style={{ background: "radial-gradient(closest-side, var(--accent-orange) 0%, transparent 70%)", opacity: 0.35 }} />
    </div>
  );
}
