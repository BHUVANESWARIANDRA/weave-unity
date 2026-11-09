import { createFileRoute, Outlet, redirect, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, PackagePlus, Share2, Activity, Users, User, ShoppingBag,
  Wallet, Landmark, BarChart3, Settings, LogOut, ChevronDown, Boxes,
  ShieldCheck, FileBarChart, Menu, WifiOff, Calendar, Search, Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile, useUserRoles, primaryRole, ROLE_LABEL, type UserRole } from "@/hooks/use-auth";
import { WeaveMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/language-context";
import { LanguageSelector } from "@/components/language-selector";
import { VoiceAssistant } from "@/components/voice-assistant";
import { useAccessibility } from "@/context/accessibility-context";
import { GlobalSearchDialog } from "@/components/global-search";
import type { TranslationKey } from "@/lib/translations";
import { useNativeApp } from "@/hooks/use-native-app";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (typeof window === "undefined") return;

    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));

    // 1. Check for OAuth errors redirected back from Supabase/Google
    const errorDesc = urlParams.get("error_description") || hashParams.get("error_description") || urlParams.get("error") || hashParams.get("error");
    if (errorDesc) {
      console.warn("[OAuth Redirect Error]", errorDesc);
      throw redirect({ to: "/login" });
    }

    // 2. PKCE code exchange if present in query string
    const code = urlParams.get("code");
    if (code) {
      try {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data?.session) {
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
      } catch (err) {
        console.warn("[OAuth] code exchange error:", err);
      }
    }

    // 3. Check current session
    let { data: { session } } = await supabase.auth.getSession();

    // 4. If hash contains access_token, wait briefly for Supabase to parse it
    if (!session && (window.location.hash.includes("access_token") || window.location.hash.includes("refresh_token"))) {
      for (let i = 0; i < 10; i++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const res = await supabase.auth.getSession();
        if (res.data.session) {
          session = res.data.session;
          break;
        }
      }
    }

    if (!session) {
      throw redirect({ to: "/login" });
    }
  },
  component: AuthedLayout,
});

type NavItem = { to: string; labelKey: TranslationKey; icon: any };

const ALL_NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { to: "/weavers", labelKey: "userManagement", icon: Users },
  { to: "/weaver-360", labelKey: "myProfile", icon: User },
  { to: "/raw-materials", labelKey: "rawMaterials", icon: Boxes },
  { to: "/yarn-receipts", labelKey: "yarnReceipts", icon: PackagePlus },
  { to: "/yarn-distributions", labelKey: "yarnDistribution", icon: Share2 },
  { to: "/production", labelKey: "productionTracking", icon: Activity },
  { to: "/calendar", labelKey: "calendar", icon: Calendar },
  { to: "/finished-products", labelKey: "finishedProducts", icon: ShoppingBag },
  { to: "/payments", labelKey: "payments", icon: Wallet },
  { to: "/schemes", labelKey: "governmentSchemes", icon: Landmark },
  { to: "/reports", labelKey: "reports", icon: BarChart3 },
  { to: "/audit-logs", labelKey: "auditLogs", icon: ShieldCheck },
  { to: "/settings", labelKey: "settings", icon: Settings },
];

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  weaver: [
    { to: "/dashboard", labelKey: "myDashboard", icon: LayoutDashboard },
    { to: "/weaver-360", labelKey: "myProfile", icon: User },
    { to: "/yarn-distributions", labelKey: "yarnDistribution", icon: Share2 },
    { to: "/production", labelKey: "myWorkOrders", icon: Activity },
    { to: "/finished-products", labelKey: "finishedProducts", icon: ShoppingBag },
    { to: "/payments", labelKey: "myPayments", icon: Wallet },
    { to: "/schemes", labelKey: "mySchemes", icon: Landmark },
    { to: "/calendar", labelKey: "calendar", icon: Calendar },
    { to: "/settings", labelKey: "settings", icon: Settings },
  ],
  officer: [
    { to: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { to: "/weavers", labelKey: "userManagement", icon: Users },
    { to: "/raw-materials", labelKey: "rawMaterials", icon: Boxes },
    { to: "/yarn-receipts", labelKey: "yarnReceipts", icon: PackagePlus },
    { to: "/yarn-distributions", labelKey: "yarnDistribution", icon: Share2 },
    { to: "/production", labelKey: "productionTracking", icon: Activity },
    { to: "/finished-products", labelKey: "finishedProducts", icon: ShoppingBag },
    { to: "/payments", labelKey: "payments", icon: Wallet },
    { to: "/schemes", labelKey: "governmentSchemes", icon: Landmark },
    { to: "/reports", labelKey: "reports", icon: BarChart3 },
    { to: "/calendar", labelKey: "calendar", icon: Calendar },
    { to: "/audit-logs", labelKey: "auditLogs", icon: ShieldCheck },
    { to: "/settings", labelKey: "settings", icon: Settings },
  ],
  government: [
    { to: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { to: "/weavers", labelKey: "userManagement", icon: Users },
    { to: "/raw-materials", labelKey: "rawMaterials", icon: Boxes },
    { to: "/yarn-distributions", labelKey: "yarnDistribution", icon: Share2 },
    { to: "/production", labelKey: "productionTracking", icon: Activity },
    { to: "/finished-products", labelKey: "finishedProducts", icon: ShoppingBag },
    { to: "/payments", labelKey: "payments", icon: Wallet },
    { to: "/schemes", labelKey: "governmentSchemes", icon: Landmark },
    { to: "/reports", labelKey: "reports", icon: FileBarChart },
    { to: "/audit-logs", labelKey: "auditLogs", icon: ShieldCheck },
  ],
  admin: ALL_NAV_ITEMS,
};

function SidebarBody({ role, onNav }: { role: UserRole; onNav?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useLanguage();
  const items = NAV_BY_ROLE[role];

  return (
    <div className="flex h-full flex-col bg-white border-r">
      <div className="flex items-center gap-3 border-b px-5 py-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md">
          <WeaveMark className="h-6 w-6" />
        </div>
        <div>
          <div className="text-lg font-extrabold tracking-tight text-blue-950">{t("appName")}</div>
          <div className="text-xs text-slate-500 leading-tight font-medium">{t("tagline")}</div>
        </div>
      </div>
      <div className="border-b px-5 py-3 bg-slate-50">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-blue-900">
          <ShieldCheck className="h-4 w-4 text-blue-700" /> {ROLE_LABEL[role]}
        </div>
      </div>
      <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {items.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNav}
              className={cn(
                "flex items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-bold transition-all",
                active
                  ? "bg-blue-700 text-white shadow-md"
                  : "text-slate-700 hover:bg-blue-50 hover:text-blue-900"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-xl bg-slate-900 p-4 text-center text-white space-y-1">
        <WeaveMark className="mx-auto h-6 w-6 text-amber-400 opacity-90" />
        <p className="text-sm font-semibold text-slate-200">
          {t("appName")} • {t("tagline")}
        </p>
      </div>
    </div>
  );
}

function AuthedLayout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const profile = useProfile(user?.id);
  const roles = useUserRoles(user);
  const role = primaryRole(roles);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const initials = (profile?.full_name || user?.email || "U").slice(0, 2).toUpperCase();
  const { isOnline } = useNativeApp();
  const { t, language } = useLanguage();
  const { simpleMode } = useAccessibility();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!user || roles.length === 0) return;
    const allowed = NAV_BY_ROLE[role].map((n) => n.to);
    if (!allowed.includes(pathname) && pathname !== "/dashboard") {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [pathname, role, user, roles.length, navigate]);

  // Ensure first-time OAuth / registered users have correct non-admin role initialized
  useEffect(() => {
    if (!user) return;
    const pendingRole = typeof window !== "undefined" && typeof localStorage !== "undefined"
      ? localStorage.getItem("weavetrack_pending_role")
      : null;

    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(async ({ data }) => {
        const userMetaRole = user.user_metadata?.role;
        if (!data) {
          const assignedRole = (pendingRole === "officer" || pendingRole === "government")
            ? pendingRole
            : (userMetaRole === "officer" || userMetaRole === "government")
              ? userMetaRole
              : "weaver";
          await supabase.from("user_roles").insert({ user_id: user.id, role: assignedRole });
          if (typeof localStorage !== "undefined") {
            localStorage.removeItem("weavetrack_pending_role");
          }
        } else if (data.role === "weaver" && (userMetaRole === "officer" || userMetaRole === "government")) {
          // Self-heal accounts that were incorrectly initialized as weaver due to missing pendingRole
          await supabase.from("user_roles").update({ role: userMetaRole }).eq("user_id", user.id);
        }
      });
  }, [user]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const bottomNavItems = NAV_BY_ROLE[role].slice(0, 5);

  return (
    <div data-role={role} className={`flex min-h-screen flex-col bg-slate-50 ${simpleMode ? "simple-mode" : ""}`}>
      <Toaster />
      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      {!isOnline && (
        <div className="bg-amber-600 px-4 py-2.5 text-center text-sm font-bold text-white flex items-center justify-center gap-2 sticky top-0 z-50 shadow-md">
          <WifiOff className="h-4 w-4" /> You are currently offline. Showing cached weaver records.
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <aside className="hidden w-64 shrink-0 border-r bg-white lg:block">
          <SidebarBody role={role} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-white px-4 sm:px-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 p-0">
                  <SidebarBody role={role} />
                </SheetContent>
              </Sheet>

              <div className="min-w-0">
                <div className="flex items-center gap-2 text-base font-extrabold sm:text-lg text-slate-900">
                  <span className="truncate">
                    {language === "te"
                      ? `నమస్కారం, ${profile?.full_name?.split(" ")[0] || ROLE_LABEL[role]}`
                      : `Welcome, ${profile?.full_name?.split(" ")[0] || ROLE_LABEL[role]}`}
                  </span>
                  <span className="hidden sm:inline">👋</span>
                </div>
                <p className="truncate text-xs sm:text-sm font-medium text-slate-500">
                  {profile?.society_name || `${ROLE_LABEL[role]} • WeaveTrack`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Global Search Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearchOpen(true)}
                className="gap-1.5 text-sm font-semibold text-slate-600 border-slate-200 hover:bg-slate-100 hidden sm:flex h-9 px-3"
              >
                <Search className="h-4 w-4 text-blue-700" />
                <span>{t("search")}</span>
              </Button>

              <VoiceAssistant allowedRoutes={NAV_BY_ROLE[role].map(({ to }) => to)} />
              <LanguageSelector />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2.5 rounded-full p-1.5 pr-2.5 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200">
                    <Avatar className="h-9 w-9 border-2 border-blue-200">
                      {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
                      <AvatarFallback className="bg-blue-700 text-white font-bold">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="hidden text-left sm:block">
                      <div className="text-[15px] font-bold leading-tight text-slate-900">{profile?.full_name || user?.email}</div>
                      <div className="text-xs font-semibold text-blue-700 leading-tight flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" /> {ROLE_LABEL[role]}
                      </div>
                    </div>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 p-3 space-y-2">
                  <div className="space-y-0.5">
                    <div className="text-sm font-extrabold text-slate-900">{profile?.full_name || "User"}</div>
                    <div className="font-mono text-xs text-slate-500 truncate">{user?.email}</div>
                  </div>
                  <div className="rounded-lg bg-blue-50/80 border border-blue-200/60 p-2.5 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-700 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-blue-800 tracking-wider">Authorized Role</div>
                      <div className="text-xs font-bold text-blue-950">{ROLE_LABEL[role]}</div>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="cursor-pointer text-[15px] font-semibold py-2">
                    <Link to="/settings">
                      <Settings className="mr-2 h-4 w-4 text-slate-500" /> {t("settings")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut} className="text-red-600 font-semibold cursor-pointer text-[15px] py-2">
                    <LogOut className="mr-2 h-4 w-4" /> {language === "te" ? "నిష్క్రమించు (Sign out)" : "Sign out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t bg-white px-1 shadow-lg lg:hidden">
        {bottomNavItems.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-2 text-[11px] font-bold transition-all",
                active ? "text-blue-700 bg-blue-50 font-extrabold" : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "scale-110 text-blue-700")} />
              <span className="truncate max-w-[70px]">{t(item.labelKey).split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
