import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useId, type FormEvent } from "react";
import {
  Loader2, Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowLeft,
  AlertCircle, KeyRound, UserPlus, CheckCircle2, Info
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BrandPanel, GoogleIcon, WeaveMark } from "@/components/brand";
import { useLanguage } from "@/context/language-context";
import { LanguageSelector } from "@/components/language-selector";
import { LanguageSelectionDialog } from "@/components/language-selection-dialog";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — WeaveTrack" },
      { name: "description", content: "Sign in to your WeaveTrack cooperative workspace." },
    ],
  }),
  component: LoginPage,
});

const ROLE_INFO = [
  { icon: "🧵", label: "Weaver", sub: "నేత కార్మికుడు" },
  { icon: "🏢", label: "Society Officer", sub: "సొసైటీ అధికారి" },
  { icon: "🏛️", label: "Govt. Officer", sub: "ప్రభుత్వ అధికారి" },
  { icon: "⚙️", label: "Admin", sub: "అడ్మిన్" },
];

function LoginPage() {
  const navigate = useNavigate();
  const { t, language, isInitialLangSet } = useLanguage();
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showLangDialog, setShowLangDialog] = useState(!isInitialLangSet);
  const [loginError, setLoginError] = useState(false);

  // Forgot password dialog state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  // Password recovery (after clicking email link) state
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const errorDesc = hashParams.get("error_description") || queryParams.get("error_description");
    const error = hashParams.get("error") || queryParams.get("error");

    if (errorDesc || error) {
      const raw = (errorDesc || error || "").replace(/\+/g, " ");
      console.warn("[OAuth Redirect Notice]", raw);
      if (raw.toLowerCase().includes("secret") || raw.toLowerCase().includes("not enabled") || raw.toLowerCase().includes("client")) {
        toast.error(
          language === "te"
            ? "Google సైన్-ఇన్ కాన్ఫిగరేషన్ లోపం. దయచేసి ఈమెయిల్ మరియు పాస్‌వర్డ్‌తో లాగిన్ అవ్వండి."
            : "Google Sign-In is not yet configured. Please sign in with email and password."
        );
      } else {
        toast.error(raw);
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (window.location.hash.includes("type=recovery")) {
      setRecoveryOpen(true);
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryOpen(true);
      }
    });

    return () => { authListener.subscription.unsubscribe(); };
  }, [language]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoginError(false);
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      toast.error(language === "te" ? "దయచేసి ఈమెయిల్ మరియు పాస్‌వర్డ్ నమోదు చేయండి." : "Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
          setLoginError(true);
          toast.error(
            language === "te"
              ? "చెల్లని ఈమెయిల్ లేదా పాస్‌వర్డ్. దయచేసి మీ వివరాలను సరిచూసుకోండి."
              : "Invalid email or password. Please verify your credentials."
          );
        } else if (msg.includes("email not confirmed")) {
          toast.error(
            language === "te"
              ? "మీ ఈమెయిల్ ఇంకా ధృవీకరించబడలేదు. దయచేసి మీ ఇన్‌బాక్స్ చూడండి."
              : "Your email is not verified yet. Please check your inbox for the confirmation link."
          );
        } else if (msg.includes("fetch failed") || msg.includes("failed to fetch") || msg.includes("network")) {
          toast.error(
            language === "te"
              ? "సర్వర్ కనెక్ట్ కాలేకపోతోంది. దయచేసి మీ ఇంటర్నెట్ సరిచూసుకోండి."
              : "Unable to reach server. Please check your internet connection."
          );
        } else if (msg.includes("too many requests") || msg.includes("rate limit")) {
          toast.error(
            language === "te"
              ? "ఎక్కువ ప్రయత్నాలు జరిగాయి. కొద్దిసేపు వేచి మళ్లీ ప్రయత్నించండి."
              : "Too many sign-in attempts. Please wait a moment and try again."
          );
        } else {
          toast.error(error.message);
        }
        return;
      }

      if (data.session) {
        toast.success(language === "te" ? "విజయవంతంగా ప్రవేశించారు! స్వాగతం!" : "Signed in successfully! Welcome back!");
        navigate({ to: "/dashboard" });
      }
    } catch (err: any) {
      const msg = (err?.message || "").toLowerCase();
      if (msg.includes("fetch") || msg.includes("network")) {
        toast.error(
          language === "te"
            ? "సర్వర్ కనెక్ట్ కాలేకపోతోంది."
            : "Unable to reach server. Please check your internet connection."
        );
      } else {
        toast.error(err instanceof Error ? err.message : t("invalidCredentials"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    const clean = resetEmail.trim();
    if (!clean) {
      toast.error(language === "te" ? "దయచేసి ఈమెయిల్ నమోదు చేయండి." : "Please enter your email.");
      return;
    }

    setResetLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(clean, {
        redirectTo: `${window.location.origin}/login#type=recovery`,
      });

      if (error) {
        toast.error(error.message);
      } else {
        setResetSuccess(true);
        toast.success(
          language === "te"
            ? "పాస్‌వర్డ్ రీసెట్ లింక్ మీ ఈమెయిల్‌కు పంపబడింది."
            : "Password reset link sent! Please check your email inbox."
        );
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to send reset email");
    } finally {
      setResetLoading(false);
    }
  }

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error(language === "te" ? "పాస్‌వర్డ్ కనీసం 8 అక్షరాలు ఉండాలి." : "Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error(language === "te" ? "పాస్‌వర్డ్‌లు సరిపోలడం లేదు." : "Passwords do not match.");
      return;
    }

    setRecoveryLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast.error(error.message);
      } else {
        toast.success(
          language === "te"
            ? "పాస్‌వర్డ్ విజయవంతంగా నవీకరించబడింది!"
            : "Password updated successfully! You can now sign in."
        );
        setRecoveryOpen(false);
        setNewPassword("");
        setConfirmNewPassword("");
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update password");
    } finally {
      setRecoveryLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("fetch") || msg.includes("network")) {
          toast.error(
            language === "te"
              ? "Google లాగిన్ సర్వర్ కనెక్ట్ కాలేదు."
              : "Unable to reach Google authentication. Please check your network."
          );
        } else if (msg.includes("not enabled") || msg.includes("unsupported") || msg.includes("secret")) {
          toast.error(
            language === "te"
              ? "Google లాగిన్ ఇంకా కాన్ఫిగర్ చేయబడలేదు. దయచేసి ఈమెయిల్ మరియు పాస్‌వర్డ్ ఉపయోగించండి."
              : "Google Sign-In is not yet configured. Please use email and password."
          );
        } else {
          toast.error(error.message);
        }
      }
    } catch (err: any) {
      const msg = (err?.message || "").toLowerCase();
      if (msg.includes("fetch") || msg.includes("network")) {
        toast.error(language === "te" ? "Google లాగిన్ సర్వర్ కనెక్ట్ కాలేదు." : "Unable to reach Google authentication.");
      } else {
        toast.error(err instanceof Error ? err.message : "Google sign-in failed.");
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  const isAnyLoading = loading || googleLoading;

  return (
    <div className="min-h-screen bg-slate-50">
      <Toaster />
      <LanguageSelectionDialog open={showLangDialog} onOpenChange={setShowLangDialog} />

      {/* ── Forgot Password Dialog ── */}
      <Dialog open={forgotOpen} onOpenChange={(o) => { setForgotOpen(o); if (!o) setResetSuccess(false); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
                <KeyRound className="h-5 w-5 text-blue-700" />
              </div>
              {language === "te" ? "పాస్‌వర్డ్ రీసెట్ చేయండి" : "Reset Your Password"}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {language === "te"
                ? "మీ నమోదిత ఈమెయిల్ నమోదు చేయండి. మేము రీసెట్ లింక్‌ను పంపుతాము."
                : "Enter your registered email and we'll send you a reset link."}
            </DialogDescription>
          </DialogHeader>

          {resetSuccess ? (
            <div className="py-4 space-y-4">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-900 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-sm">{language === "te" ? "రీసెట్ లింక్ పంపబడింది!" : "Reset Link Sent!"}</p>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    {language === "te"
                      ? `${resetEmail} కు రీసెట్ లింక్ పంపబడింది. ఇన్‌బాక్స్ మరియు స్పామ్ ఫోల్డర్ చూడండి.`
                      : `A reset link was sent to ${resetEmail}. Check your inbox and spam folder.`}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" onClick={() => { setForgotOpen(false); setResetSuccess(false); }} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold">
                  {language === "te" ? "పూర్తయింది" : "Done"}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="reset-email" className="font-semibold text-sm">{t("email")}</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="reset-email"
                    type="email"
                    required
                    placeholder="your@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="pl-9 h-11"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button type="button" variant="outline" onClick={() => setForgotOpen(false)} disabled={resetLoading} className="flex-1">
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={resetLoading} className="flex-1 bg-blue-700 hover:bg-blue-800 text-white font-bold">
                  {resetLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {language === "te" ? "రీసెట్ లింక్ పంపండి" : "Send Reset Link"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Set New Password Dialog (after clicking email link) ── */}
      <Dialog open={recoveryOpen} onOpenChange={setRecoveryOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
                <Lock className="h-5 w-5 text-blue-700" />
              </div>
              {language === "te" ? "కొత్త పాస్‌వర్డ్ సృష్టించండి" : "Create New Password"}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {language === "te"
                ? "మీ ఖాతా కోసం సురక్షితమైన కొత్త పాస్‌వర్డ్ నమోదు చేయండి."
                : "Enter a strong new password for your WeaveTrack account."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdatePassword} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="new-password" className="font-semibold text-sm">
                {language === "te" ? "కొత్త పాస్‌వర్డ్ (కనీసం 8 అక్షరాలు)" : "New Password (min 8 characters)"}
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  aria-label={showNewPassword ? "Hide password" : "Show password"}
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-new-password" className="font-semibold text-sm">
                {language === "te" ? "కొత్త పాస్‌వర్డ్ నిర్ధారించండి" : "Confirm New Password"}
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="confirm-new-password"
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="h-11 pl-9"
                />
              </div>
              {confirmNewPassword && (
                <p className={`text-xs font-semibold flex items-center gap-1 ${newPassword === confirmNewPassword ? "text-emerald-600" : "text-rose-600"}`}>
                  {newPassword === confirmNewPassword
                    ? <><CheckCircle2 className="h-3.5 w-3.5" />{language === "te" ? "సరిపోయాయి" : "Passwords match"}</>
                    : <><AlertCircle className="h-3.5 w-3.5" />{language === "te" ? "సరిపోలడం లేదు" : "Passwords do not match"}</>
                  }
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="submit"
                disabled={recoveryLoading}
                className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold h-11"
              >
                {recoveryLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {language === "te" ? "పాస్‌వర్డ్ సేవ్ చేయండి" : "Update Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Main Layout ── */}
      <div className="grid min-h-screen lg:grid-cols-2">
        <BrandPanel />

        <div className="flex items-center justify-center p-6 sm:p-10 relative bg-white">
          {/* Language + back controls */}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <LanguageSelector />
          </div>
          <div className="absolute top-4 left-4 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
              <ArrowLeft className="h-4 w-4" />
              {language === "te" ? "వెనక్కి" : "Back"}
            </Link>
          </div>

          <div className="w-full max-w-md space-y-7">

            {/* Mobile brand header */}
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md">
                <WeaveMark />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight text-blue-950">{t("appName")}</div>
                <div className="text-xs text-muted-foreground">{t("tagline")}</div>
              </div>
            </div>

            {/* Page heading */}
            <div className="space-y-1.5">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                {language === "te" ? "లాగిన్ చేయండి" : "Welcome back"}
              </h2>
              <p className="text-[15px] text-slate-500">
                {language === "te"
                  ? "మీ WeaveTrack ఖాతాకు సైన్-ఇన్ అవ్వండి."
                  : "Sign in to your WeaveTrack cooperative account."}
              </p>
            </div>

            {/* Role info strip */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-2 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" />
                {language === "te" ? "అన్ని హోదాలు ఇక్కడే లాగిన్ అవ్వండి" : "All roles sign in here"}
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {ROLE_INFO.map((r) => (
                  <div key={r.label} className="flex flex-col items-center gap-0.5 rounded-lg bg-white/80 border border-blue-100 py-2 px-1 text-center shadow-sm">
                    <span className="text-base">{r.icon}</span>
                    <span className="text-[10px] font-bold text-slate-800 leading-tight">{r.label}</span>
                    <span className="text-[9px] text-slate-500 leading-tight">{r.sub}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Google Sign-In */}
            <div>
              <Button
                type="button"
                variant="outline"
                className="w-full h-12 border-slate-300 font-semibold text-[15px] hover:bg-slate-50 transition-colors gap-3"
                onClick={handleGoogle}
                disabled={isAnyLoading}
                aria-label="Continue with Google"
              >
                {googleLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
                <span>{t("continueWithGoogle")}</span>
              </Button>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold px-1">
                {language === "te" ? "లేదా ఈమెయిల్‌తో" : "or sign in with email"}
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Email + Password Form */}
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor={emailId} className="font-semibold text-sm text-slate-700">
                  {t("email")}
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (loginError) setLoginError(false); }}
                    className="h-12 pl-10 text-base focus-visible:ring-blue-500"
                    disabled={isAnyLoading}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor={passwordId} className="font-semibold text-sm text-slate-700">
                    {t("password")}
                  </Label>
                  <button
                    type="button"
                    onClick={() => { setResetEmail(email.trim()); setResetSuccess(false); setForgotOpen(true); }}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline underline-offset-2 cursor-pointer transition-colors"
                    tabIndex={0}
                  >
                    {language === "te" ? "పాస్‌వర్డ్ మర్చిపోయారా?" : "Forgot password?"}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    id={passwordId}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (loginError) setLoginError(false); }}
                    className="h-12 pl-10 pr-11 text-base focus-visible:ring-blue-500"
                    disabled={isAnyLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded cursor-pointer transition-colors"
                    tabIndex={0}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {/* Error banner */}
              {loginError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 space-y-3 shadow-sm" role="alert">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-red-950">
                        {language === "te" ? "లాగిన్ వివరాలు సరిపోలలేదు" : "Invalid email or password"}
                      </p>
                      <p className="text-red-800 text-xs leading-relaxed">
                        {language === "te"
                          ? "సరైన ఈమెయిల్ మరియు పాస్‌వర్డ్ ఇవ్వండి. పాస్‌వర్డ్ మర్చిపోతే క్రింద 'పాస్‌వర్డ్ రీసెట్' ఉపయోగించండి."
                          : "Please check your credentials. Use 'Forgot password?' to reset, or register a new account."}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1 border-t border-red-200/70">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => { setResetEmail(email.trim()); setResetSuccess(false); setForgotOpen(true); }}
                      className="h-8 text-xs font-bold border-red-200 text-red-800 hover:bg-red-100 bg-white cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5 mr-1 text-red-600" />
                      {language === "te" ? "పాస్‌వర్డ్ రీసెట్" : "Reset Password"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => navigate({ to: "/register" })}
                      className="h-8 text-xs font-bold border-red-200 text-red-800 hover:bg-red-100 bg-white cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5 mr-1 text-red-600" />
                      {language === "te" ? "కొత్తగా నమోదు అవ్వండి" : "Create Account"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Sign In button */}
              <Button
                type="submit"
                disabled={isAnyLoading}
                className="w-full h-12 bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white font-bold text-base shadow-md transition-colors cursor-pointer"
              >
                {loading
                  ? <><Loader2 className="h-5 w-5 animate-spin mr-2" />{language === "te" ? "లాగిన్ అవుతోంది..." : "Signing in..."}</>
                  : (language === "te" ? "లాగిన్ చేయండి" : "Sign in")
                }
              </Button>
            </form>

            {/* Footer links */}
            <div className="space-y-3 text-center">
              <p className="text-[15px] text-slate-600">
                {language === "te" ? "కొత్త ఖాతా కావాలా?" : "Don't have an account?"}{" "}
                <Link to="/register" className="font-bold text-blue-700 hover:text-blue-900 hover:underline underline-offset-2">
                  {language === "te" ? "నమోదు చేసుకోండి" : "Create account"}
                </Link>
              </p>
              <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-700 transition-colors">
                <ArrowLeft className="h-4 w-4" />
                {language === "te" ? "ముఖ్య పుటకి వెళ్లండి" : "Back to Home"}
              </Link>
            </div>

            {/* Security badge */}
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              {language === "te" ? "సురక్షిత సహకార వ్యవస్థ • వీవ్ట్రాక్" : "Secure Cooperative System • WeaveTrack"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
