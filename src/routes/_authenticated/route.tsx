import { createFileRoute, Outlet, redirect, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, PackagePlus, Share2, Activity, Users, ShoppingBag,
  Wallet, Landmark, BarChart3, Bell, Settings, LogOut, ChevronDown, Boxes,
  UserCog, ShieldCheck, FileBarChart,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile, useUserRoles, primaryRole, ROLE_LABEL, type UserRole } from "@/hooks/use-auth";
import { WeaveMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Toaster } from "@/components/ui/sonner";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: AuthedLayout,
});

type NavItem = { to: string; label: string; icon: any };

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  admin: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/weavers", label: "Manage Weavers", icon: Users },
    { to: "/raw-materials", label: "Raw Materials", icon: Boxes },
    { to: "/yarn-receipts", label: "Receive Cotton Yarn", icon: PackagePlus },
    { to: "/yarn-distributions", label: "Yarn Distribution", icon: Share2 },
    { to: "/production", label: "Production Tracking", icon: Activity },
    { to: "/finished-products", label: "Finished Products", icon: ShoppingBag },
    { to: "/payments", label: "Payments", icon: Wallet },
    { to: "/schemes", label: "Government Schemes", icon: Landmark },
    { to: "/reports", label: "Reports & Analytics", icon: BarChart3 },
    { to: "/user-management", label: "User Management", icon: UserCog },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ],
  officer: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/yarn-receipts", label: "Receive Cotton Yarn", icon: PackagePlus },
    { to: "/yarn-distributions", label: "Yarn Distribution", icon: Share2 },
    { to: "/production", label: "Production Tracking", icon: Activity },
    { to: "/finished-products", label: "Collect Finished Products", icon: ShoppingBag },
    { to: "/payments", label: "Payments", icon: Wallet },
    { to: "/schemes", label: "Government Schemes", icon: Landmark },
    { to: "/reports", label: "Daily Reports", icon: BarChart3 },

    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ],
  weaver: [
    { to: "/dashboard", label: "My Dashboard", icon: LayoutDashboard },
    { to: "/production", label: "My Work Orders", icon: Activity },
    { to: "/payments", label: "My Payments", icon: Wallet },
    { to: "/schemes", label: "Government Schemes", icon: Landmark },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "My Profile", icon: Settings },
  ],
  government: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/production", label: "Production Reports", icon: Activity },
    { to: "/raw-materials", label: "Stock Reports", icon: Boxes },
    { to: "/payments", label: "Payment Reports", icon: Wallet },
    { to: "/schemes", label: "Scheme Reports", icon: Landmark },
    { to: "/reports", label: "Analytics", icon: FileBarChart },
  ],
};

function SidebarBody({ role, onNav }: { role: UserRole; onNav?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = NAV_BY_ROLE[role];
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 border-b px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <WeaveMark />
        </div>
        <div>
          <div className="text-base font-semibold tracking-tight">WeaveTrack</div>
          <div className="text-[11px] text-muted-foreground leading-tight">Cotton Handloom<br />Management System</div>
        </div>
      </div>
      <div className="border-b px-5 py-3">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> {ROLE_LABEL[role]} Portal
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} onClick={onNav}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}>
              <Icon className="h-4 w-4" /> {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-xl bg-[color:var(--foreground)] p-4 text-center text-white">
        <WeaveMark className="mx-auto h-6 w-6 opacity-70" />
        <p className="mt-2 text-xs leading-relaxed text-white/80">
          Handloom is our heritage,<br />Technology is our strength.
        </p>
      </div>
    </div>
  );
}

function AuthedLayout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const profile = useProfile(user?.id);
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const initials = (profile?.full_name || user?.email || "U").slice(0, 2).toUpperCase();
  const [unread, setUnread] = useState(0);

  // Guard: block routes not permitted for this role
  useEffect(() => {
    if (!user || roles.length === 0) return;
    const allowed = NAV_BY_ROLE[role].map((n) => n.to);
    if (!allowed.includes(pathname) && pathname !== "/dashboard") {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [pathname, role, user, roles.length, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false)
      .then(({ count }) => setUnread(count ?? 0));
  }, [user]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  return (
    <div data-role={role} className="flex min-h-screen bg-[oklch(0.985_0.005_255)]">
      <Toaster />
      <aside className="hidden w-64 shrink-0 border-r lg:block">
        <SidebarBody role={role} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden"><Menu className="h-5 w-5" /></Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0"><SidebarBody role={role} /></SheetContent>
            </Sheet>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold sm:text-base">
                <span className="truncate">Welcome back, {profile?.full_name?.split(" ")[0] || ROLE_LABEL[role]}</span>
                <span className="hidden sm:inline">👋</span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {profile?.society_name || `${ROLE_LABEL[role]} • WeaveTrack`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/notifications" className="relative rounded-full p-2 hover:bg-muted">
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
                  {unread}
                </span>
              )}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-muted">
                  <Avatar className="h-9 w-9">
                    {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
                    <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="hidden text-left sm:block">
                    <div className="text-sm font-medium leading-tight">{profile?.full_name || user?.email}</div>
                    <div className="text-[11px] text-muted-foreground leading-tight">{ROLE_LABEL[role]}</div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to="/settings"><Settings className="mr-2 h-4 w-4" />Settings</Link></DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
