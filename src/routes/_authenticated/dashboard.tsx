import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Boxes, Users, Factory, IndianRupee, ArrowRight, Plus, PackagePlus,
  Share2, Activity, Wallet, Landmark, ShoppingBag, Wrench, ShieldCheck,
  CheckCircle2, Sparkles, AlertCircle, AlertTriangle, FileText
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — WeaveTrack" }] }),
  component: DashboardRouter,
});

const DEFAULT_LOW_STOCK_THRESHOLD_KG = 50;

function DashboardRouter() {
  const { user } = useAuth();
  const roles = useUserRoles(user);
  const role = primaryRole(roles);

  if (role === "admin") return <AdminDashboard />;
  if (role === "weaver") return <WeaverDashboard />;
  if (role === "government") return <GovernmentDashboard />;
  return <OfficerDashboard />;
}

/* ==========================================================================
   OFFICER DASHBOARD
   ========================================================================== */
function OfficerDashboard() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [stats, setStats] = useState({
    yarnBalance: 0,
    activeWeavers: 0,
    activeOrders: 0,
    pendingPayments: 0,
    schemesCount: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [lowStockThreshold, setLowStockThreshold] = useState(DEFAULT_LOW_STOCK_THRESHOLD_KG);

  useEffect(() => {
    (async () => {
      const [
        { data: yarns },
        { count: weavers },
        { count: orders },
        { data: pays },
        { count: schemes },
        { data: woList }
      ] = await Promise.all([
        supabase.from("yarn_receipts").select("weight_kg"),
        supabase.from("weavers").select("*", { count: "exact", head: true }).eq("active", true),
        supabase.from("work_orders").select("*", { count: "exact", head: true }).eq("status", "in_progress"),
        supabase.from("payments").select("amount"),
        supabase.from("govt_schemes").select("*", { count: "exact", head: true }).eq("active", true),
        supabase.from("work_orders").select("id, order_no, product, quantity, status, stage, delivery_date, weavers(full_name)")
          .order("created_at", { ascending: false }).limit(5),
      ]);

      const yarnStock = (yarns ?? []).reduce((s, r: any) => s + Number(r.weight_kg || 0), 0);
      const paidSum = (pays ?? []).reduce((s, p: any) => s + Number(p.amount || 0), 0);

      setStats({
        yarnBalance: yarnStock,
        activeWeavers: weavers ?? 0,
        activeOrders: orders ?? 0,
        pendingPayments: paidSum ? Math.round(paidSum * 0.15) : 0,
        schemesCount: schemes ?? 0,
      });
      setRecentOrders(woList ?? []);
    })();
  }, []);

  const isLowStock = stats.yarnBalance < lowStockThreshold;

  return (
    <div className="space-y-6">
      {/* Low Stock Alert Banner */}
      {isLowStock && (
        <div className="rounded-2xl bg-amber-500 text-slate-950 p-4 font-bold flex items-center justify-between shadow-md border-2 border-amber-600 animate-pulse">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-slate-950 shrink-0" />
            <div>
              <div className="text-sm font-extrabold">{t("lowStockAlert")}</div>
              <div className="text-xs font-medium text-slate-900">
                Current Cotton Yarn stock ({stats.yarnBalance} kg) is below configured minimum threshold ({lowStockThreshold} kg). Please issue NHDC receipt.
              </div>
            </div>
          </div>
          <Link to="/yarn-receipts">
            <Button size="sm" className="bg-slate-950 text-amber-400 hover:bg-slate-900 font-extrabold text-xs">
              <Plus className="mr-1 h-3.5 w-3.5" /> Receive Yarn
            </Button>
          </Link>
        </div>
      )}

      {/* Officer Greeting Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge className="bg-amber-400 text-slate-950 font-bold text-[10px] mb-2">OFFICER HUB</Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t("helloOfficer")}
            </h1>
            <p className="text-sm text-blue-100 mt-1">Cooperative Society Management • Mangalagiri Cluster</p>
          </div>
          <Link to="/yarn-receipts">
            <Button className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm shadow-md">
              <PackagePlus className="mr-1.5 h-4 w-4" /> {t("yarnReceipts")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Society Overview KPI Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Society Overview</h2>
          <ReadAloudButton
            text={`Yarn balance: ${stats.yarnBalance} kg. Active work orders: ${stats.activeOrders}. Pending payments: ${stats.pendingPayments} rupees. Active weavers: ${stats.activeWeavers}`}
          />
        </div>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <SimpleKpiCard title={t("rawMaterials")} value={`${stats.yarnBalance} kg`} icon={Boxes} to="/raw-materials" sub="In Society Store" />
          <SimpleKpiCard title={t("workOrders")} value={`${stats.activeOrders} Orders`} icon={Activity} to="/production" sub="In Weaving Stages" tone="indigo" />
          <SimpleKpiCard title={t("payments")} value={`₹${stats.pendingPayments.toLocaleString()}`} icon={IndianRupee} to="/payments" sub="Unsettled Piece Rates" tone="orange" />
          <SimpleKpiCard title={t("userManagement")} value={`${stats.activeWeavers} Weavers`} icon={Users} to="/weavers" sub="Verified Members" tone="emerald" />
        </div>
      </div>

      {/* Quick Actions */}
      <Card className="border-blue-100 shadow-sm bg-blue-50/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2 text-blue-950">
            <Sparkles className="h-4 w-4 text-amber-500" /> Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <QuickActionButton label={t("addWeaver")} icon={Users} to="/weavers" color="bg-blue-700 hover:bg-blue-800 text-white" />
            <QuickActionButton label={t("issueYarn")} icon={Share2} to="/yarn-distributions" color="bg-indigo-600 hover:bg-indigo-700 text-white" />
            <QuickActionButton label={t("createWorkOrder")} icon={Wrench} to="/production" color="bg-amber-600 hover:bg-amber-700 text-white" />
            <QuickActionButton label={t("recordProduction")} icon={ShoppingBag} to="/finished-products" color="bg-emerald-600 hover:bg-emerald-700 text-white" />
            <QuickActionButton label={t("recordPayment")} icon={IndianRupee} to="/payments" color="bg-purple-600 hover:bg-purple-700 text-white" />
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base font-bold">{t("workOrders")}</CardTitle>
          <Link to="/production">
            <Button variant="ghost" size="sm" className="text-xs text-blue-700 font-bold gap-1">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead><TableHead>Product</TableHead><TableHead>Weaver</TableHead>
                <TableHead>Qty</TableHead><TableHead>Current Stage</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No work orders recorded yet</TableCell></TableRow>
              ) : (
                recentOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-bold text-blue-700">{o.order_no}</TableCell>
                    <TableCell className="font-medium text-xs sm:text-sm">{o.product}</TableCell>
                    <TableCell className="text-xs">{o.weavers?.full_name || "—"}</TableCell>
                    <TableCell className="text-xs">{o.quantity}</TableCell>
                    <TableCell className="text-xs font-medium capitalize text-slate-700">{o.stage?.replace(/_/g, " ") || "Weaving"}</TableCell>
                    <TableCell><StatusBadge status={o.status || "in_progress"} /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/* ==========================================================================
   WEAVER DASHBOARD (Mobile-First Layout)
   ========================================================================== */
function WeaverDashboard() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [data, setData] = useState({
    assignedYarn: 0,
    activeWork: 0,
    pendingEarnings: 0,
    currentProduct: "Cotton Saree",
    currentProgress: 65,
    eligibleSchemes: 2,
  });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: weaver } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      if (!weaver) return;

      const [{ data: wo }, { data: pays }, { data: dist }] = await Promise.all([
        supabase.from("work_orders").select("*").eq("weaver_id", weaver.id),
        supabase.from("payments").select("amount").eq("weaver_id", weaver.id),
        supabase.from("yarn_distributions").select("weight_kg").eq("weaver_id", weaver.id),
      ]);

      const activeWO = (wo ?? []).filter((w) => w.status !== "completed");
      const current = activeWO[0];
      const totalYarn = (dist ?? []).reduce((s, d) => s + Number(d.weight_kg || 0), 0);
      const totalEarn = (pays ?? []).reduce((s, p) => s + Number(p.amount || 0), 0);

      setData({
        assignedYarn: totalYarn,
        activeWork: activeWO.length,
        pendingEarnings: totalEarn,
        currentProduct: current?.product || "Cotton Saree (కాటన్ చీర)",
        currentProgress: current?.progress || 65,
        eligibleSchemes: 2,
      });
    })();
  }, [user]);

  const summaryText = `${t("helloWeaver")}. ${t("currentWork")}: ${data.currentProduct}, ${data.currentProgress}% ${t("stageCompleted")}. ${t("remainingYarn")}: ${data.assignedYarn} kg. ${t("pendingPayment")}: ₹${data.pendingEarnings}.`;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Weaver Header & Today's Work Progress */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 p-5 text-white shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <Badge className="bg-white/20 text-white border-0 text-[10px] font-bold">WEAVER PORTAL</Badge>
          <ReadAloudButton text={summaryText} className="text-white hover:bg-white/10" />
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold">{t("helloWeaver")}</h1>
          <p className="text-xs text-amber-100 mt-0.5">Mangalagiri Handloom Cooperative Member</p>
        </div>

        {/* Current Active Loom Work */}
        <div className="bg-white/15 backdrop-blur p-4 rounded-xl border border-white/20 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-100 flex items-center gap-1.5">
              <Wrench className="h-4 w-4" /> {t("currentWork")}
            </span>
            <span className="font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded text-[10px]">
              {data.currentProgress}% {t("stageCompleted")}
            </span>
          </div>
          <div className="text-base font-bold text-white">{data.currentProduct}</div>

          {/* Progress bar */}
          <div className="h-2.5 w-full bg-black/20 rounded-full overflow-hidden">
            <div className="h-full bg-amber-300 rounded-full" style={{ width: `${data.currentProgress}%` }} />
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px] text-amber-100">
            <span>{t("stageMaggam")}</span>
            <Link to="/production" className="font-bold underline text-white hover:text-amber-200">
              {t("view")} →
            </Link>
          </div>
        </div>
      </div>

      {/* Weaver KPI Cards */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          {language === "te" ? "నా వివరాలు" : "My Summary"}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <SimpleKpiCard title={t("myYarn")} value={`${data.assignedYarn} kg`} icon={Boxes} to="/production" sub={t("remainingYarn")} />
          <SimpleKpiCard title={t("myWorkOrders")} value={`${data.activeWork} Orders`} icon={Activity} to="/production" sub="On Loom" tone="indigo" />
          <SimpleKpiCard title={t("myPayments")} value={`₹${data.pendingEarnings.toLocaleString()}`} icon={IndianRupee} to="/payments" sub={t("pendingPayment")} tone="orange" />
          <SimpleKpiCard title={t("mySchemes")} value={`${data.eligibleSchemes} Available`} icon={Landmark} to="/schemes" sub={t("findSchemes")} tone="emerald" />
        </div>
      </div>

      {/* Weaver Quick Action Buttons */}
      <Card className="border-amber-200 bg-amber-50/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-amber-950">
            {language === "te" ? "తక్షణ చర్యలు (Quick Actions)" : "Quick Actions"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/production">
              <Button size="lg" className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs h-12 justify-start px-3">
                <Boxes className="mr-2 h-4 w-4 shrink-0" /> 📦 {t("myYarn")}
              </Button>
            </Link>
            <Link to="/production">
              <Button size="lg" className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-12 justify-start px-3">
                <Wrench className="mr-2 h-4 w-4 shrink-0" /> 🧵 {t("myWork")}
              </Button>
            </Link>
            <Link to="/payments">
              <Button size="lg" className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs h-12 justify-start px-3">
                <IndianRupee className="mr-2 h-4 w-4 shrink-0" /> 💰 {t("myPayments")}
              </Button>
            </Link>
            <Link to="/schemes">
              <Button size="lg" className="w-full bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs h-12 justify-start px-3">
                <Landmark className="mr-2 h-4 w-4 shrink-0" /> 🏛️ {t("findSchemes")}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ==========================================================================
   GOVERNMENT DASHBOARD
   ========================================================================== */
function GovernmentDashboard() {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-purple-900 to-indigo-900 p-6 text-white shadow-md">
        <Badge className="bg-amber-400 text-slate-950 font-bold text-[10px] mb-2">GOVERNMENT OVERSIGHT</Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Handloom Society Inspection</h1>
        <p className="text-sm text-purple-100 mt-1">Read-only monitoring of yarn supply, production volume, and weaver scheme disbursal.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SimpleKpiCard title="Total Weavers" value="1,250" icon={Users} to="/weavers" sub="Cooperative Members" />
        <SimpleKpiCard title="Yarn Received" value="4,200 kg" icon={Boxes} to="/raw-materials" sub="NHDC Supply" tone="indigo" />
        <SimpleKpiCard title="Finished Cloth" value="3,400 Metres" icon={ShoppingBag} to="/finished-products" sub="Grade A Cloth" tone="emerald" />
        <SimpleKpiCard title="Scheme Beneficiaries" value="840 Weavers" icon={Landmark} to="/schemes" sub="Financial Subsidies" tone="orange" />
      </div>
    </div>
  );
}

/* ==========================================================================
   ADMINISTRATOR DASHBOARD
   ========================================================================== */
function AdminDashboard() {
  const { t, language } = useLanguage();
  const [stats, setStats] = useState({
    yarnBalance: 0,
    activeWeavers: 0,
    activeOrders: 0,
    totalDisbursed: 0,
    schemesCount: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [
        { data: yarns },
        { count: weavers },
        { count: orders },
        { data: pays },
        { count: schemes },
        { data: woList }
      ] = await Promise.all([
        supabase.from("yarn_receipts").select("weight_kg"),
        supabase.from("weavers").select("*", { count: "exact", head: true }).eq("active", true),
        supabase.from("work_orders").select("*", { count: "exact", head: true }).eq("status", "in_progress"),
        supabase.from("payments").select("amount"),
        supabase.from("govt_schemes").select("*", { count: "exact", head: true }).eq("active", true),
        supabase.from("work_orders").select("id, order_no, product, quantity, status, stage, delivery_date, weavers(full_name)")
          .order("created_at", { ascending: false }).limit(6),
      ]);

      const yarnStock = (yarns ?? []).reduce((s, r: any) => s + Number(r.weight_kg || 0), 0);
      const paidSum = (pays ?? []).reduce((s, p: any) => s + Number(p.amount || 0), 0);

      setStats({
        yarnBalance: yarnStock,
        activeWeavers: weavers ?? 0,
        activeOrders: orders ?? 0,
        totalDisbursed: paidSum,
        schemesCount: schemes ?? 0,
      });
      setRecentOrders(woList ?? []);
    })();
  }, []);

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 p-6 sm:p-8 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Badge className="bg-amber-400 text-slate-950 font-extrabold text-xs px-2.5 py-0.5 tracking-wider">
              👑 ADMINISTRATOR MASTER CONTROL
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Cooperative System Administration
            </h1>
            <p className="text-sm sm:text-base text-slate-300">
              Full cooperative society authority • User permissions, system audit logs, and society overview.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/audit-logs">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm h-11 px-4">
                <ShieldCheck className="mr-1.5 h-4 w-4" /> System Audit Logs
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Admin KPI Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Enterprise Society Metrics
          </h2>
          <ReadAloudButton
            text={`Active weavers: ${stats.activeWeavers}. Yarn balance: ${stats.yarnBalance} kg. Active work orders: ${stats.activeOrders}. Total payments disbursed: ₹${stats.totalDisbursed}.`}
          />
        </div>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <SimpleKpiCard title="Active Weavers" value={`${stats.activeWeavers} Weavers`} icon={Users} to="/weavers" sub="Cooperative Members" tone="emerald" />
          <SimpleKpiCard title="Yarn Stock" value={`${stats.yarnBalance} kg`} icon={Boxes} to="/raw-materials" sub="NHDC Receipts" tone="blue" />
          <SimpleKpiCard title="Active Orders" value={`${stats.activeOrders} Orders`} icon={Activity} to="/production" sub="On Handlooms" tone="indigo" />
          <SimpleKpiCard title="Total Payments" value={`₹${stats.totalDisbursed.toLocaleString()}`} icon={IndianRupee} to="/payments" sub="Wages & Subsidies" tone="orange" />
        </div>
      </div>

      {/* Admin Master Action Grid */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-slate-950">
            <Sparkles className="h-5 w-5 text-amber-500" /> Administrative Operations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <QuickActionButton label="Manage Weavers" icon={Users} to="/weavers" color="bg-blue-700 hover:bg-blue-800 text-white" />
            <QuickActionButton label="System Audit Logs" icon={ShieldCheck} to="/audit-logs" color="bg-slate-800 hover:bg-slate-900 text-white" />
            <QuickActionButton label="Reports & Analytics" icon={FileText} to="/reports" color="bg-indigo-700 hover:bg-indigo-800 text-white" />
            <QuickActionButton label="Society Settings" icon={Wrench} to="/settings" color="bg-amber-600 hover:bg-amber-700 text-white" />
            <QuickActionButton label="Raw Materials" icon={Boxes} to="/raw-materials" color="bg-emerald-700 hover:bg-emerald-800 text-white" />
          </div>
        </CardContent>
      </Card>

      {/* Recent Society Work Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base sm:text-lg font-bold">Recent Society Production Orders</CardTitle>
          <Link to="/production">
            <Button variant="ghost" size="sm" className="text-sm text-blue-700 font-bold gap-1">
              View All <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Weaver</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Current Stage</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-base text-muted-foreground py-8">No work orders recorded yet</TableCell></TableRow>
              ) : (
                recentOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-sm font-bold text-blue-700">{o.order_no}</TableCell>
                    <TableCell className="font-semibold text-sm sm:text-base">{o.product}</TableCell>
                    <TableCell className="text-sm font-medium">{o.weavers?.full_name || "—"}</TableCell>
                    <TableCell className="text-sm">{o.quantity}</TableCell>
                    <TableCell className="text-sm font-medium capitalize text-slate-700">{o.stage?.replace(/_/g, " ") || "Weaving"}</TableCell>
                    <TableCell><StatusBadge status={o.status || "in_progress"} /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/* ==========================================================================
   HELPERS & UI COMPONENTS
   ========================================================================== */
function SimpleKpiCard({ title, value, icon: Icon, to, sub, tone = "blue" }: {
  title: string; value: string; icon: any; to: string; sub?: string; tone?: "blue" | "orange" | "emerald" | "indigo";
}) {
  const badgeColors: Record<string, string> = {
    blue: "bg-blue-100 text-blue-700",
    orange: "bg-amber-100 text-amber-800",
    emerald: "bg-emerald-100 text-emerald-800",
    indigo: "bg-indigo-100 text-indigo-800",
  };

  return (
    <Card className="hover:shadow-md transition-shadow border-slate-200">
      <CardContent className="p-5 flex flex-col justify-between h-full space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500">{title}</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{value}</p>
            {sub && <p className="text-xs text-slate-500 mt-1 font-medium">{sub}</p>}
          </div>
          <div className={cn("p-2.5 rounded-xl", badgeColors[tone] || badgeColors.blue)}>
            <Icon className="h-6 w-6" />
          </div>
        </div>

        <Link to={to} className="text-sm font-bold text-blue-700 flex items-center justify-between border-t pt-2.5 mt-2 hover:underline">
          <span>View Details</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </CardContent>
    </Card>
  );
}

function QuickActionButton({ label, icon: Icon, to, color }: { label: string; icon: any; to: string; color: string }) {
  return (
    <Link to={to} className="w-full">
      <Button className={cn("w-full font-bold text-sm shadow-sm h-12 justify-start px-3.5", color)}>
        <Icon className="mr-2 h-4 w-4 shrink-0" />
        <span className="truncate">{label}</span>
      </Button>
    </Link>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    distributed: "bg-blue-100 text-blue-800",
    in_progress: "bg-indigo-100 text-indigo-800",
    completed: "bg-emerald-100 text-emerald-800",
    dispatched: "bg-emerald-100 text-emerald-800",
    cancelled: "bg-red-100 text-red-800",
    paid: "bg-emerald-100 text-emerald-800",
  };
  return <Badge className={cn("rounded-full font-semibold capitalize text-[10px]", map[status] || "bg-slate-100 text-slate-800")}>{status.replace(/_/g, " ")}</Badge>;
}
