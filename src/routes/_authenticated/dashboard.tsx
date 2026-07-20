import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Boxes, Users, Factory, IndianRupee, TrendingUp, PackageCheck,
  Truck, ClipboardCheck, Wrench, Sparkles, Landmark, ShoppingBag, Wallet, Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole, ROLE_LABEL } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — WeaveTrack" }] }),
  component: DashboardRouter,
});

function DashboardRouter() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  if (role === "weaver") return <WeaverDashboard />;
  if (role === "government") return <GovernmentDashboard />;
  return <DashboardPage />;
}


type Stats = {
  yarnStock: number; weavers: number; production: number; payments: number;
};

const yarnBars = [
  { name: "White", value: 420 }, { name: "Blue", value: 310 },
  { name: "Red", value: 260 }, { name: "Green", value: 180 },
  { name: "Yellow", value: 240 }, { name: "Black", value: 150 },
];
const monthLine = [
  { m: "Jan", v: 210 }, { m: "Feb", v: 260 }, { m: "Mar", v: 240 },
  { m: "Apr", v: 320 }, { m: "May", v: 380 }, { m: "Jun", v: 340 },
  { m: "Jul", v: 410 }, { m: "Aug", v: 460 },
];
const paymentsPie = [
  { name: "Paid", value: 62, color: "var(--brand)" },
  { name: "Pending", value: 24, color: "var(--accent-orange)" },
  { name: "Overdue", value: 14, color: "oklch(0.55 0.22 25)" },
];

const STAGES = [
  { key: "yarn", label: "Yarn Received", icon: PackageCheck },
  { key: "dist", label: "Distributed", icon: Truck },
  { key: "weav", label: "Weaving", icon: Wrench },
  { key: "qc", label: "Quality Check", icon: ClipboardCheck },
  { key: "fin", label: "Finished", icon: Sparkles },
];

function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ yarnStock: 0, weavers: 0, production: 0, payments: 0 });
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: yarns }, { count: weavers }, { count: production }, { data: pays }, { data: wo }] = await Promise.all([
        supabase.from("yarn_receipts").select("weight_kg"),
        supabase.from("weavers").select("*", { count: "exact", head: true }).eq("active", true),
        supabase.from("work_orders").select("*", { count: "exact", head: true }).eq("status", "in_progress"),
        supabase.from("payments").select("amount"),
        supabase.from("work_orders").select("id, order_no, product, quantity, status, delivery_date, weavers(full_name)").order("created_at", { ascending: false }).limit(5),
      ]);
      const yarnStock = (yarns ?? []).reduce((s, r: any) => s + Number(r.weight_kg || 0), 0);
      const paid = (pays ?? []).reduce((s, p: any) => s + Number(p.amount || 0), 0);
      setStats({ yarnStock, weavers: weavers ?? 0, production: production ?? 0, payments: paid });
      setOrders(wo ?? []);
    })();
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(120deg,var(--brand)_0%,oklch(0.42_0.19_260)_60%,var(--accent-orange)_140%)] p-6 text-white sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-widest text-white/80">Empowering weavers</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Strengthening tradition, one thread at a time</h1>
          <p className="mt-2 text-sm text-white/85">
            Track cotton yarn from NHDC receipt through weaver allocation, quality checks and final dispatch — all in one place.
          </p>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{ backgroundImage: "repeating-linear-gradient(90deg,#fff 0 1px,transparent 1px 14px),repeating-linear-gradient(0deg,#fff 0 1px,transparent 1px 14px)" }} />
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi title="Yarn Stock (kg)" value={stats.yarnStock.toLocaleString()} icon={Boxes} trend="+8.2%" />
        <Kpi title="Active Weavers" value={stats.weavers.toLocaleString()} icon={Users} trend="+3" tone="orange" />
        <Kpi title="In Production" value={stats.production.toLocaleString()} icon={Factory} trend="+12%" />
        <Kpi title="Payments Cleared" value={`₹${stats.payments.toLocaleString()}`} icon={IndianRupee} trend="+5.4%" tone="orange" />
      </div>

      {/* Production Progress */}
      <Card>
        <CardHeader><CardTitle>Production Progress</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center overflow-x-auto pb-2">
            {STAGES.map((s, i) => {
              const Icon = s.icon;
              const active = i < 3;
              return (
                <div key={s.key} className="flex flex-1 min-w-[120px] items-center">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className={cn("flex h-11 w-11 items-center justify-center rounded-full ring-4",
                      active ? "bg-primary text-primary-foreground ring-primary/15" : "bg-muted text-muted-foreground ring-muted")}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={cn("text-xs font-medium", active ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
                  </div>
                  {i < STAGES.length - 1 && (
                    <div className={cn("mx-2 h-0.5 flex-1", i < 2 ? "bg-primary" : "bg-muted")} />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Orders + Yarn chart */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Work Orders</CardTitle>
            <Badge variant="secondary" className="rounded-full">Live</Badge>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead><TableHead>Product</TableHead><TableHead>Weaver</TableHead>
                  <TableHead>Qty</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No work orders yet</TableCell></TableRow>
                )}
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.order_no}</TableCell>
                    <TableCell>{o.product}</TableCell>
                    <TableCell>{o.weavers?.full_name || "—"}</TableCell>
                    <TableCell>{o.quantity}</TableCell>
                    <TableCell>{o.delivery_date ?? "—"}</TableCell>
                    <TableCell><StatusBadge status={o.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Cotton Yarn Stock</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yarnBars}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" fill="var(--brand)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Line + Pie */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Monthly Production</CardTitle>
            <div className="flex items-center gap-1 text-xs text-emerald-600"><TrendingUp className="h-4 w-4" />+18%</div>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthLine}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="m" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="v" stroke="var(--accent-orange)" strokeWidth={3} dot={{ r: 4, fill: "var(--accent-orange)" }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Payments Overview</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentsPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {paymentsPie.map((e) => <Cell key={e.name} fill={e.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 flex justify-center gap-4 text-xs">
              {paymentsPie.map((p) => (
                <div key={p.name} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                  {p.name} <span className="text-muted-foreground">{p.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ title, value, icon: Icon, trend, tone = "blue" }: {
  title: string; value: string; icon: any; trend?: string; tone?: "blue" | "orange";
}) {
  const bg = tone === "orange" ? "bg-[color:var(--accent-orange)]/10 text-[color:var(--accent-orange)]" : "bg-primary/10 text-primary";
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
            {trend && <p className="mt-1 text-xs text-emerald-600">{trend} this week</p>}
          </div>
          <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", bg)}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WeaverDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ assigned: 0, pending: 0, completed: 0, earnings: 0, current: "—" });
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: weaver } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      if (!weaver) return;
      const [{ data: wo }, { data: pays }, { data: dist }] = await Promise.all([
        supabase.from("work_orders").select("id, order_no, product, quantity, status, delivery_date").eq("weaver_id", weaver.id).order("created_at", { ascending: false }),
        supabase.from("payments").select("amount, status").eq("weaver_id", weaver.id),
        supabase.from("yarn_distributions").select("quantity_kg").eq("weaver_id", weaver.id),
      ]);
      const pending = (wo ?? []).filter((o: any) => o.status !== "completed").length;
      const completed = (wo ?? []).filter((o: any) => o.status === "completed").length;
      const earnings = (pays ?? []).filter((p: any) => p.status === "paid").reduce((s, p: any) => s + Number(p.amount || 0), 0);
      const assigned = (dist ?? []).reduce((s, d: any) => s + Number(d.quantity_kg || 0), 0);
      const current = (wo ?? []).find((o: any) => o.status === "in_progress")?.product || (wo ?? [])[0]?.product || "—";
      setData({ assigned, pending, completed, earnings, current });
      setOrders(wo ?? []);
    })();
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[linear-gradient(120deg,var(--brand)_0%,var(--accent-orange)_120%)] p-6 text-white sm:p-8">
        <p className="text-xs font-medium uppercase tracking-widest text-white/80">My Loom</p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Every thread tells your story</h1>
        <p className="mt-2 text-sm text-white/85">Track your assigned work, current production stage and earnings — all in one place.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi title="Cotton Assigned (kg)" value={data.assigned.toLocaleString()} icon={Boxes} />
        <Kpi title="Current Stage" value={data.current} icon={Activity} tone="orange" />
        <Kpi title="Pending Work" value={String(data.pending)} icon={Wrench} />
        <Kpi title="Total Earnings" value={`₹${data.earnings.toLocaleString()}`} icon={IndianRupee} tone="orange" />
      </div>
      <Card><CardHeader><CardTitle>My Work Orders</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto"><Table>
          <TableHeader><TableRow><TableHead>Order #</TableHead><TableHead>Product</TableHead><TableHead>Qty</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>
            {orders.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No work assigned yet</TableCell></TableRow>}
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-medium">{o.order_no}</TableCell>
                <TableCell>{o.product}</TableCell>
                <TableCell>{o.quantity}</TableCell>
                <TableCell>{o.delivery_date || "—"}</TableCell>
                <TableCell><StatusBadge status={o.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table></CardContent>
      </Card>
    </div>
  );
}

function GovernmentDashboard() {
  const [data, setData] = useState({ weavers: 0, distributed: 0, production: 0, beneficiaries: 0 });
  useEffect(() => {
    (async () => {
      const [{ count: weavers }, { data: dist }, { count: production }, { count: bene }] = await Promise.all([
        supabase.from("weavers").select("*", { count: "exact", head: true }),
        supabase.from("yarn_distributions").select("quantity_kg"),
        supabase.from("finished_products").select("*", { count: "exact", head: true }),
        supabase.from("scheme_enrollments").select("*", { count: "exact", head: true }),
      ]);
      const distributed = (dist ?? []).reduce((s, d: any) => s + Number(d.quantity_kg || 0), 0);
      setData({ weavers: weavers ?? 0, distributed, production: production ?? 0, beneficiaries: bene ?? 0 });
    })();
  }, []);
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[linear-gradient(120deg,var(--brand)_0%,var(--accent-orange)_120%)] p-6 text-white sm:p-8">
        <p className="text-xs font-medium uppercase tracking-widest text-white/80">Government Oversight</p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Handloom Cooperative Insights</h1>
        <p className="mt-2 text-sm text-white/85">Read-only oversight across weavers, yarn distribution, production and welfare schemes.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi title="Total Weavers" value={data.weavers.toLocaleString()} icon={Users} />
        <Kpi title="Cotton Distributed (kg)" value={data.distributed.toLocaleString()} icon={Truck} tone="orange" />
        <Kpi title="Monthly Production" value={data.production.toLocaleString()} icon={ShoppingBag} />
        <Kpi title="Scheme Beneficiaries" value={data.beneficiaries.toLocaleString()} icon={Landmark} tone="orange" />
      </div>
      <Card><CardHeader><CardTitle>Access Notice</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          As a Government Officer, your access is <span className="font-medium text-foreground">read-only</span>. You can review production, distribution, payments and scheme reports across the cooperative network.
        </CardContent>
      </Card>
    </div>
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
    overdue: "bg-red-100 text-red-800",
    ready: "bg-blue-100 text-blue-800",
  };
  return <Badge className={cn("rounded-full font-medium capitalize", map[status] || "bg-muted text-foreground")}>{status.replace("_", " ")}</Badge>;
}
