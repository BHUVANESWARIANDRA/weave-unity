import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useId, type FormEvent } from "react";
import {
  Loader2, Mail, Lock, User, Phone, MapPin, Building2, Eye, EyeOff,
  ShieldCheck, ArrowLeft, IdCard, Briefcase, Check, X, AlertCircle,
  Info, ChevronRight
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrandPanel, GoogleIcon, WeaveMark } from "@/components/brand";
import { useLanguage } from "@/context/language-context";
import { LanguageSelector } from "@/components/language-selector";
import { LanguageSelectionDialog } from "@/components/language-selection-dialog";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create account — WeaveTrack" },
      { name: "description", content: "Register your WeaveTrack cooperative account." },
    ],
  }),
  component: RegisterPage,
});

type UserRoleOption = "weaver" | "officer" | "government";

function getPasswordStrength(pwd: string): { score: number; label: string; labelTe: string; color: string; bg: string } {
  if (!pwd) return { score: 0, label: "", labelTe: "", color: "text-slate-400", bg: "bg-slate-200" };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
  if (/\d|[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", labelTe: "బలహీనమైనది", color: "text-rose-600", bg: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", labelTe: "మధ్యస్థం", color: "text-amber-600", bg: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", labelTe: "మంచిది", color: "text-blue-600", bg: "bg-blue-500" };
  return { score: 4, label: "Strong", labelTe: "బలమైనది", color: "text-emerald-600", bg: "bg-emerald-500" };
}

const ROLES: { value: UserRoleOption; icon: string; label: string; labelTe: string; desc: string }[] = [
  { value: "weaver", icon: "🧵", label: "Weaver", labelTe: "నేత కార్మికుడు", desc: "Register as a cotton handloom weaver" },
  { value: "officer", icon: "🏢", label: "Society Officer", labelTe: "సొసైటీ అధికారి", desc: "Society / Cooperative administrator" },
  { value: "government", icon: "🏛️", label: "Government Officer", labelTe: "ప్రభుత్వ అధికారి", desc: "Read-only monitoring access" },
];

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <span className="font-semibold text-sm text-slate-700">
      {children}{required && <span className="text-rose-500 ml-0.5">*</span>}
    </span>
  );
}

function SectionBanner({ icon, title, color }: { icon: string; title: string; color: string }) {
  return (
    <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider ${color}`}>
      <span>{icon}</span>
      <span>{title}</span>
    </div>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const { t, language, isInitialLangSet } = useLanguage();

  // Role
  const [role, setRole] = useState<UserRoleOption>("weaver");

  // Common fields
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const pwdStrength = getPasswordStrength(password);

  // Weaver-specific
  const [society, setSociety] = useState("");
  const [weaverCode, setWeaverCode] = useState(`WVR-${Math.floor(1000 + Math.random() * 9000)}`);
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Female");
  const [aadhaar, setAadhaar] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [ifscCode, setIfscCode] = useState("");

  // Officer-specific
  const [employeeId, setEmployeeId] = useState("");
  const [designation, setDesignation] = useState("Society Secretary");
  const [officeAddress, setOfficeAddress] = useState("");
  const [joiningDate, setJoiningDate] = useState("");

  // Government-specific
  const [govtDepartment, setGovtDepartment] = useState("Handlooms & Textiles Department");
  const [govtOffice, setGovtOffice] = useState("District Handloom Office");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showLangDialog, setShowLangDialog] = useState(!isInitialLangSet);

  const isAnyLoading = loading || googleLoading;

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
            ? "Google సైన్-ఇన్ కాన్ఫిగరేషన్ లోపం. దయచేసి ఈమెయిల్ మరియు పాస్‌వర్డ్‌తో నమోదు చేసుకోండి."
            : "Google Sign-In is not yet configured. Please register with email and password."
        );
      } else {
        toast.error(raw);
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [language]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (password.length < 8) {
      toast.error(language === "te" ? "పాస్‌వర్డ్ కనీసం 8 అక్షరాలు ఉండాలి." : "Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error(language === "te" ? "పాస్‌వర్డ్‌లు సరిపోలడం లేదు." : "Passwords do not match. Please verify.");
      return;
    }

    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumberOrSymbol = /\d|[^A-Za-z0-9]/.test(password);

    if (!hasUpper || !hasLower || !hasNumberOrSymbol) {
      toast.error(
        language === "te"
          ? "పాస్‌వర్డ్‌లో పెద్ద అక్షరం, చిన్న అక్షరం మరియు ఒక సంఖ్య లేదా గుర్తు ఉండాలి."
          : "Password must include uppercase, lowercase, and at least one number or symbol."
      );
      return;
    }

    // Role-specific validation
    if (role === "weaver") {
      if (!weaverCode.trim()) return toast.error(language === "te" ? "నేత కార్మికుడి ID అవసరం" : "Weaver Member ID is required");
      if (!society.trim()) return toast.error(language === "te" ? "సొసైటీ పేరు అవసరం" : "Society Name is required");
      if (!village.trim()) return toast.error(language === "te" ? "గ్రామం అవసరం" : "Village is required");
      if (!district.trim()) return toast.error(language === "te" ? "జిల్లా పేరు అవసరం" : "District is required");
    } else if (role === "officer") {
      if (!society.trim()) return toast.error(language === "te" ? "సొసైటీ పేరు అవసరం" : "Society Name is required");
      if (!employeeId.trim()) return toast.error(language === "te" ? "ఉద్యోగి ID అవసరం" : "Employee ID is required");
      if (!designation.trim()) return toast.error(language === "te" ? "హోదా అవసరం" : "Designation is required");
      if (!district.trim()) return toast.error(language === "te" ? "జిల్లా పేరు అవసరం" : "District is required");
    } else if (role === "government") {
      if (!govtDepartment.trim()) return toast.error(language === "te" ? "శాఖ పేరు అవసరం" : "Department is required");
      if (!employeeId.trim()) return toast.error(language === "te" ? "అధికారి ID అవసరం" : "Officer ID is required");
      if (!designation.trim()) return toast.error(language === "te" ? "హోదా అవసరం" : "Designation is required");
      if (!district.trim()) return toast.error(language === "te" ? "జిల్లా అవసరం" : "District is required");
      if (!govtOffice.trim()) return toast.error(language === "te" ? "ప్రభుత్వ కార్యాలయం అవసరం" : "Government Office is required");
    }

    // Security: never create admin via public registration
    const allowedRoles: UserRoleOption[] = ["weaver", "officer", "government"];
    if (!allowedRoles.includes(role) || (role as string) === "admin") {
      toast.error("Administrator accounts cannot be registered publicly. Please contact system admin.");
      return;
    }

    setLoading(true);
    try {
      const societyNameFinal = role === "government" ? govtOffice : (society || "Mangalagiri Cotton Cooperative");

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName.trim(),
            phone: mobile.trim(),
            society_name: societyNameFinal,
            village: village.trim(),
            district: district.trim(),
            role,
            weaver_code: role === "weaver" ? weaverCode.trim() : undefined,
            employee_id: role !== "weaver" ? employeeId.trim() : undefined,
            designation: role !== "weaver" ? designation.trim() : undefined,
            govt_department: role === "government" ? govtDepartment.trim() : undefined,
            govt_office: role === "government" ? govtOffice.trim() : undefined,
          },
        },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("already registered") || msg.includes("already exists") || msg.includes("user_already_exists")) {
          toast.error(
            language === "te"
              ? "ఈ ఈమెయిల్‌తో ఇప్పటికే ఖాతా ఉంది. దయచేసి లాగిన్ అవ్వండి."
              : "An account with this email already exists. Please sign in."
          );
        } else if (msg.includes("weak_password") || msg.includes("password should be at least")) {
          toast.error(language === "te" ? "పాస్‌వర్డ్ బలంగా లేదు." : "Password is too weak. Use letters, numbers and symbols.");
        } else if (msg.includes("fetch failed") || msg.includes("network")) {
          toast.error(language === "te" ? "సర్వర్ కనెక్ట్ కాలేకపోతోంది." : "Unable to reach server. Check your internet connection.");
        } else if (msg.includes("rate limit") || msg.includes("too many requests")) {
          toast.error(language === "te" ? "ఎక్కువ ప్రయత్నాలు జరిగాయి. కొద్దిసేపు వేచి మళ్లీ ప్రయత్నించండి." : "Too many attempts. Please wait a moment and try again.");
        } else {
          toast.error(error.message);
        }
        return;
      }

      const newUser = data.user;
      if (newUser) {
        await supabase.from("profiles").upsert({
          id: newUser.id,
          full_name: fullName,
          phone: mobile,
          society_name: societyNameFinal,
          village: village || null,
          district: district || null,
          address: address || officeAddress || null,
          dob: dob || null,
          gender: role === "weaver" ? gender : null,
          aadhaar: aadhaar || null,
          bank_account: bankAccount || null,
          ifsc_code: ifscCode || null,
          weaver_code: role === "weaver" ? weaverCode : null,
          employee_id: role !== "weaver" ? employeeId : null,
          designation: role !== "weaver" ? designation : null,
          govt_department: role === "government" ? govtDepartment : null,
          govt_office: role === "government" ? govtOffice : null,
          joining_date: joiningDate || null,
        });

        await supabase.from("user_roles").upsert(
          { user_id: newUser.id, role },
          { onConflict: "user_id" }
        );

        if (role === "weaver") {
          await supabase.from("weavers").upsert({
            user_id: newUser.id,
            full_name: fullName,
            code: weaverCode,
            phone: mobile,
            address: address || `${village ? village + ", " : ""}${district || "Mangalagiri Cluster"}`,
            active: true,
          });
        }
      }

      if (data.session) {
        toast.success(t("accountCreatedSuccess"));
        navigate({ to: "/dashboard" });
      } else {
        toast.success(t("accountCreatedSuccess"));
        toast.info(t("verifyEmailPrompt"));
        navigate({ to: "/login" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    try {
      if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
        localStorage.setItem("weavetrack_pending_role", role);
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("fetch") || msg.includes("network")) {
          toast.error(language === "te" ? "Google లాగిన్ సర్వర్ కనెక్ట్ కాలేదు." : "Unable to reach Google authentication. Check your network.");
        } else if (msg.includes("not enabled") || msg.includes("unsupported") || msg.includes("secret")) {
          toast.error(language === "te"
            ? "Google లాగిన్ ఇంకా కాన్ఫిగర్ చేయబడలేదు. ఈమెయిల్ మరియు పాస్‌వర్డ్ ఉపయోగించండి."
            : "Google Sign-In is not yet configured. Please use email and password."
          );
        } else {
          toast.error(error.message);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Toaster />
      <LanguageSelectionDialog open={showLangDialog} onOpenChange={setShowLangDialog} />

      <div className="grid min-h-screen lg:grid-cols-2">
        <BrandPanel />

        <div className="flex items-start justify-center p-6 sm:p-10 relative bg-white overflow-y-auto">
          {/* Controls row */}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <LanguageSelector />
          </div>
          <div className="absolute top-4 left-4 lg:hidden">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
              <ArrowLeft className="h-4 w-4" />
              {language === "te" ? "లాగిన్‌కు వెళ్లండి" : "Back to sign in"}
            </Link>
          </div>

          <div className="w-full max-w-lg space-y-6 my-6 pt-8 lg:pt-0">

            {/* Mobile brand */}
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md">
                <WeaveMark />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-blue-950">{t("appName")}</div>
                <div className="text-[11px] text-muted-foreground font-medium">{t("tagline")}</div>
              </div>
            </div>

            {/* Heading */}
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                {language === "te" ? "కొత్త ఖాతా సృష్టించండి" : "Create your account"}
              </h2>
              <p className="text-sm text-slate-500">
                {language === "te"
                  ? "మీ హోదాను ఎంచుకొని పత్తి చేనేత వ్యవస్థలో నమోదు చేసుకోండి."
                  : "Join the WeaveTrack cotton handloom cooperative system."}
              </p>
            </div>

            {/* Admin note */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-900">
              <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {language === "te"
                  ? "అడ్మిన్ ఖాతాలు ఇక్కడ నమోదు కాదు. అడ్మిన్ అయితే సిస్టమ్ అడ్మిన్‌ని సంప్రదించండి."
                  : "Admin accounts are not publicly registered. Contact your system administrator if you need Admin access."}
              </span>
            </div>

            {/* Google Sign-Up */}
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 border-slate-300 font-semibold shadow-sm gap-3 hover:bg-slate-50"
              onClick={handleGoogle}
              disabled={isAnyLoading}
            >
              {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
              <span>{t("continueWithGoogle")}</span>
            </Button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                {language === "te" ? "లేదా ఈమెయిల్‌తో నమోదు చేయండి" : "or register with email"}
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* ══ REGISTRATION FORM ══ */}
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>

              {/* ── ROLE SELECTOR ── */}
              <div className="space-y-2">
                <Label className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                  <ShieldCheck className="h-4 w-4 text-blue-700" />
                  {t("selectRole")}<span className="text-rose-500">*</span>
                </Label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ROLES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      className={`flex flex-col items-start gap-1 rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                        role === r.value
                          ? "border-blue-600 bg-blue-50 shadow-sm ring-2 ring-blue-200"
                          : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
                      }`}
                    >
                      <span className="text-xl">{r.icon}</span>
                      <span className={`text-sm font-bold leading-tight ${role === r.value ? "text-blue-900" : "text-slate-800"}`}>
                        {language === "te" ? r.labelTe : r.label}
                      </span>
                      <span className="text-[10px] text-slate-500 leading-tight">{r.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* ── COMMON FIELDS ── */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {language === "te" ? "వ్యక్తిగత వివరాలు" : "Personal Information"}
                </p>

                {/* Full Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name"><FieldLabel required>{t("fullName")}</FieldLabel></Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="reg-name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={role === "weaver" ? "K. Veeraiah" : "S. Lakshmi Devi"}
                      className="h-11 pl-9 text-base"
                      disabled={isAnyLoading}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Mobile */}
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-mobile"><FieldLabel required>{t("mobileNumber")}</FieldLabel></Label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="reg-mobile"
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="9876543210"
                        className="h-11 pl-9"
                        disabled={isAnyLoading}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">
                      <FieldLabel required>
                        {role === "government"
                          ? (language === "te" ? "అధికారిక ఈమెయిల్" : "Official Email")
                          : t("email")}
                      </FieldLabel>
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={role === "government" ? "officer@ap.gov.in" : "you@coop.in"}
                        className="h-11 pl-9"
                        disabled={isAnyLoading}
                      />
                    </div>
                  </div>
                </div>

                {/* Password row */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Password */}
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-pwd"><FieldLabel required>{t("password")}</FieldLabel></Label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="reg-pwd"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-11 pl-9 pr-10"
                          disabled={isAnyLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      {/* Strength bar */}
                      {password && (
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-medium">{language === "te" ? "పాస్‌వర్డ్ బలం:" : "Strength:"}</span>
                            <span className={`font-bold ${pwdStrength.color}`}>
                              {language === "te" ? pwdStrength.labelTe : pwdStrength.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1 h-1.5">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className={`h-full rounded-full transition-all duration-300 ${pwdStrength.score >= i ? pwdStrength.bg : "bg-slate-200"}`} />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-cpwd"><FieldLabel required>{t("confirmPassword")}</FieldLabel></Label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="reg-cpwd"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-11 pl-9"
                          disabled={isAnyLoading}
                        />
                      </div>
                      {confirmPassword && (
                        <p className={`text-xs font-semibold flex items-center gap-1 ${password === confirmPassword ? "text-emerald-600" : "text-rose-600"}`}>
                          {password === confirmPassword
                            ? <><Check className="h-3.5 w-3.5" />{language === "te" ? "సరిపోయాయి" : "Passwords match"}</>
                            : <><X className="h-3.5 w-3.5" />{language === "te" ? "సరిపోలడం లేదు" : "Passwords do not match"}</>
                          }
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Requirements checklist */}
                  <div className="rounded-lg bg-white border border-slate-200 p-3 text-xs grid grid-cols-3 gap-y-1.5 gap-x-2">
                    {[
                      { check: password.length >= 8, en: "8+ characters", te: "8+ అక్షరాలు" },
                      { check: /[a-z]/.test(password) && /[A-Z]/.test(password), en: "Upper & lower", te: "పెద్ద & చిన్న" },
                      { check: /\d|[^A-Za-z0-9]/.test(password), en: "Number/symbol", te: "సంఖ్య/గుర్తు" },
                    ].map((req, i) => (
                      <span key={i} className={`flex items-center gap-1 ${req.check ? "text-emerald-600 font-bold" : "text-slate-400"}`}>
                        {req.check
                          ? <Check className="h-3.5 w-3.5 shrink-0" />
                          : <span className="inline-block h-1.5 w-1.5 rounded-full bg-slate-300 shrink-0 mx-0.5" />
                        }
                        {language === "te" ? req.te : req.en}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* ══ WEAVER FIELDS ══ */}
              {role === "weaver" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-4">
                  <SectionBanner icon="🧵" title={language === "te" ? "నేత కార్మికుడి వివరాలు" : "Weaver Information"} color="text-amber-900 bg-amber-100" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="weaverCode"><FieldLabel required>Weaver ID / Member ID</FieldLabel></Label>
                      <Input
                        id="weaverCode"
                        required
                        value={weaverCode}
                        onChange={(e) => setWeaverCode(e.target.value)}
                        placeholder="WVR-5421"
                        className="h-10 font-mono text-sm"
                        disabled={isAnyLoading}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="society-w"><FieldLabel required>{t("societyName")}</FieldLabel></Label>
                      <Input
                        id="society-w"
                        required
                        value={society}
                        onChange={(e) => setSociety(e.target.value)}
                        placeholder="Mangalagiri Weavers Cooperative"
                        className="h-10 text-sm"
                        disabled={isAnyLoading}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="village-w"><FieldLabel required>{t("village")}</FieldLabel></Label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input id="village-w" required value={village} onChange={(e) => setVillage(e.target.value)} placeholder="Mangalagiri" className="h-10 pl-9 text-sm" disabled={isAnyLoading} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="district-w"><FieldLabel required>{t("district")}</FieldLabel></Label>
                      <Input id="district-w" required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Guntur" className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="address-w"><FieldLabel required>Full Address</FieldLabel></Label>
                    <Input id="address-w" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Door No, Street, Village" className="h-10 text-sm" disabled={isAnyLoading} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="dob-w"><FieldLabel required>Date of Birth</FieldLabel></Label>
                      <Input id="dob-w" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gender-w"><FieldLabel required>Gender</FieldLabel></Label>
                      <Select value={gender} onValueChange={setGender}>
                        <SelectTrigger id="gender-w" className="h-10 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Female">Female (స్త్రీ)</SelectItem>
                          <SelectItem value="Male">Male (పురుషుడు)</SelectItem>
                          <SelectItem value="Other">Other (ఇతర)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="rounded-lg bg-white/70 border border-amber-200 p-3 space-y-2">
                    <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wide">Optional — Financial Details</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="aadhaar" className="text-[11px] font-semibold text-slate-600">Aadhaar No.</Label>
                        <Input id="aadhaar" value={aadhaar} onChange={(e) => setAadhaar(e.target.value)} placeholder="12-digit" className="h-9 text-xs" disabled={isAnyLoading} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="bankAccount" className="text-[11px] font-semibold text-slate-600">Bank A/C</Label>
                        <Input id="bankAccount" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} placeholder="Account No." className="h-9 text-xs" disabled={isAnyLoading} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="ifscCode" className="text-[11px] font-semibold text-slate-600">IFSC Code</Label>
                        <Input id="ifscCode" value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} placeholder="SBIN0001234" className="h-9 text-xs font-mono uppercase" disabled={isAnyLoading} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ══ SOCIETY OFFICER FIELDS ══ */}
              {role === "officer" && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
                  <SectionBanner icon="🏢" title={language === "te" ? "సొసైటీ అధికారి వివరాలు" : "Society Officer Information"} color="text-blue-900 bg-blue-100" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="society-o"><FieldLabel required>{t("societyName")}</FieldLabel></Label>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input id="society-o" required value={society} onChange={(e) => setSociety(e.target.value)} placeholder="Mangalagiri Weavers Coop. Society" className="h-10 pl-9 text-sm" disabled={isAnyLoading} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="employeeId-o"><FieldLabel required>Employee / Officer ID</FieldLabel></Label>
                      <div className="relative">
                        <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input id="employeeId-o" required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="OFF-2024-09" className="h-10 pl-9 text-sm font-mono" disabled={isAnyLoading} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="designation-o"><FieldLabel required>Designation</FieldLabel></Label>
                      <div className="relative">
                        <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input id="designation-o" required value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Secretary / Asst. Manager" className="h-10 pl-9 text-sm" disabled={isAnyLoading} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="district-o"><FieldLabel required>{t("district")}</FieldLabel></Label>
                      <Input id="district-o" required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Guntur District" className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="officeAddress-o"><FieldLabel required>Office / Society Address</FieldLabel></Label>
                    <Input id="officeAddress-o" required value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} placeholder="Cooperative Building, Main Road, Mangalagiri" className="h-10 text-sm" disabled={isAnyLoading} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="village-o">{t("village")} / Cluster</Label>
                      <Input id="village-o" value={village} onChange={(e) => setVillage(e.target.value)} placeholder="Mangalagiri" className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="joiningDate-o">Joining Date (Optional)</Label>
                      <Input id="joiningDate-o" type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                  </div>
                </div>
              )}

              {/* ══ GOVERNMENT OFFICER FIELDS ══ */}
              {role === "government" && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-4">
                  <SectionBanner icon="🏛️" title={language === "te" ? "ప్రభుత్వ అధికారి వివరాలు" : "Government Officer Information"} color="text-emerald-900 bg-emerald-100" />

                  <div className="rounded-lg bg-white/70 border border-emerald-200 px-3 py-2 flex items-center gap-2 text-xs text-emerald-900">
                    <AlertCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{language === "te" ? "ప్రభుత్వ అధికారి ఖాతా చదవడానికి మాత్రమే (Read-only)." : "Government Officer account has read-only monitoring access."}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="govtDept"><FieldLabel required>Government Department</FieldLabel></Label>
                      <Input id="govtDept" required value={govtDepartment} onChange={(e) => setGovtDepartment(e.target.value)} placeholder="Handlooms & Textiles Dept." className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="employeeId-g"><FieldLabel required>Officer / Employee ID</FieldLabel></Label>
                      <div className="relative">
                        <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input id="employeeId-g" required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="GOVT-AP-884" className="h-10 pl-9 text-sm font-mono" disabled={isAnyLoading} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="designation-g"><FieldLabel required>Designation</FieldLabel></Label>
                      <Input id="designation-g" required value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Asst. Director / Inspector" className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="district-g"><FieldLabel required>Assigned District</FieldLabel></Label>
                      <Input id="district-g" required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Guntur & Krishna Zone" className="h-10 text-sm" disabled={isAnyLoading} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="govtOffice"><FieldLabel required>Government Office Name</FieldLabel></Label>
                    <Input id="govtOffice" required value={govtOffice} onChange={(e) => setGovtOffice(e.target.value)} placeholder="District Handloom Development Office" className="h-10 text-sm" disabled={isAnyLoading} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="officeAddress-g"><FieldLabel required>Office Address</FieldLabel></Label>
                    <Input id="officeAddress-g" required value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} placeholder="Collectorate Complex, Guntur" className="h-10 text-sm" disabled={isAnyLoading} />
                  </div>
                </div>
              )}

              {/* ── Submit ── */}
              <Button
                type="submit"
                disabled={isAnyLoading}
                className="w-full h-12 bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white font-bold text-base shadow-md transition-colors cursor-pointer gap-2"
              >
                {loading
                  ? <><Loader2 className="h-5 w-5 animate-spin" />{language === "te" ? "నమోదు అవుతోంది..." : "Creating account..."}</>
                  : <>{language === "te" ? "ఖాతా సృష్టించండి" : "Create Account"}<ChevronRight className="h-5 w-5" /></>
                }
              </Button>
            </form>

            {/* Footer links */}
            <div className="space-y-3 text-center">
              <p className="text-sm text-slate-600">
                {language === "te" ? "ఇప్పటికే ఖాతా ఉందా?" : "Already have an account?"}{" "}
                <Link to="/login" className="font-bold text-blue-700 hover:underline underline-offset-2">
                  {language === "te" ? "లాగిన్ అవ్వండి" : "Sign in"}
                </Link>
              </p>
              <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 transition-colors">
                <ArrowLeft className="h-3.5 w-3.5" />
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
