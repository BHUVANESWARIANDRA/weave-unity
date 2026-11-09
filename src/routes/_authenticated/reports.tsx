import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { ExportMenu } from "@/components/report-export-menu";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Activity, Users, Boxes, Wallet, Landmark, AlertTriangle, Share2, ShoppingBag, Loader2
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "Reports & Analytics — WeaveTrack" },
      { name: "description", content: "Production, raw material, weaver, payment and government scheme reports for your handloom cooperative society." },
      { property: "og:title", content: "Reports & Analytics — WeaveTrack" },
      { property: "og:description", content: "Production, raw material, weaver, payment and scheme analytics for handloom cooperatives." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportsPage,
});

const LOW_STOCK_KG = 25;
const CHART_COLORS = [
  "#1d4ed8", // Deep blue
  "#f59e0b", // Warm amber
  "#10b981", // Emerald green
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#6366f1", // Indigo
];

type Row = Record<string, any>;

function inRange(date: string | null | undefined, from: string, to: string) {
  if (!date) return true; // If record has no date, keep it
  const d = date.slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

function num(v: any): number {
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

function money(v: number) {
  return `₹${num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function periodKey(date: string | null | undefined, period: "daily" | "weekly" | "monthly" | "yearly") {
  if (!date) return "Unknown";
  const d = date.slice(0, 10);
  if (period === "daily") return d;
  if (period === "yearly") return d.slice(0, 4);
  if (period === "monthly") return d.slice(0, 7);
  const dt = new Date(d + "T00:00:00Z");
  const day = dt.getUTCDay();
  dt.setUTCDate(dt.getUTCDate() - ((day + 6) % 7));
  return dt.toISOString().slice(0, 10);
}

function Kpi({ icon: Icon, label, value, hint, tone = "blue" }: {
  icon: any; label: string; value: string; hint?: string; tone?: "blue" | "emerald" | "amber" | "purple" | "indigo";
}) {
  const bgMap = {
    blue: "bg-blue-100 text-blue-800",
    emerald: "bg-emerald-100 text-emerald-800",
    amber: "bg-amber-100 text-amber-800",
    purple: "bg-purple-100 text-purple-800",
    indigo: "bg-indigo-100 text-indigo-800",
  };
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="flex items-start gap-3 p-4">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold ${bgMap[tone] || bgMap.blue}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</div>
          <div className="mt-0.5 truncate text-xl font-extrabold text-slate-900">{value}</div>
          {hint && <div className="text-[11px] font-medium text-slate-500 mt-0.5">{hint}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2 py-4">
        <CardTitle className="text-base font-bold text-slate-900">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ReportSection({
  title, cols, rows, empty, society, dateRange, filename,
}: {
  title: string;
  cols: string[];
  rows: (string | number)[][];
  empty: string;
  society?: string;
  dateRange?: { from?: string; to?: string };
  filename?: string;
}) {
  return (
    <Section
      title={title}
      action={<ExportMenu title={title} cols={cols} rows={rows} society={society} dateRange={dateRange} filename={filename} />}
    >
      <ReportTable cols={cols} rows={rows} empty={empty} />
    </Section>
  );
}

function ReportsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const canAccess = role === "admin" || role === "officer" || role === "government" || role === "weaver";

  const today = new Date().toISOString().slice(0, 10);
  const defaultFrom = "2024-01-01"; // Default from 2024 to include historical database entries

  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(today);
  const [weaverId, setWeaverId] = useState("all");
  const [productType, setProductType] = useState("all");
  const [schemeId, setSchemeId] = useState("all");
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(true);

  const [weavers, setWeavers] = useState<Row[]>([]);
  const [schemes, setSchemes] = useState<Row[]>([]);
  const [products, setProducts] = useState<Row[]>([]);
  const [receipts, setReceipts] = useState<Row[]>([]);
  const [dists, setDists] = useState<Row[]>([]);
  const [orders, setOrders] = useState<Row[]>([]);
  const [payments, setPayments] = useState<Row[]>([]);
  const [enrollments, setEnrollments] = useState<Row[]>([]);
  const [society, setSociety] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    supabase.from("profiles").select("society_name").eq("id", user.id).maybeSingle()
      .then(({ data }) => setSociety(data?.society_name || "Mangalagiri Cotton Cooperative Society"));
  }, [user?.id]);

  const range = { from, to };

  useEffect(() => {
    if (!canAccess) return;
    (async () => {
      setLoading(true);
      const [w, s, fp, yr, yd, wo, pay, se] = await Promise.all([
        supabase.from("weavers").select("id, code, full_name, active"),
        supabase.from("govt_schemes").select("id, name, active"),
        supabase.from("finished_products").select("id, product, product_type, quantity, quality_grade, finished_on, weaver_id, work_order_id"),
        supabase.from("yarn_receipts").select("id, supplier, yarn_type, lot_number, weight_kg, received_on, invoice_no"),
        supabase.from("yarn_distributions").select("id, weaver_id, yarn_type, product_type, weight_kg, distributed_on, status, yarn_receipt_id, work_order_id"),
        supabase.from("work_orders").select("id, order_no, product, quantity, status, stage, progress, weaver_id, delivery_date, created_at"),
        supabase.from("payments").select("id, weaver_id, amount, payment_type, paid_on"),
        supabase.from("scheme_enrollments").select("id, scheme_id, weaver_id, status, eligible, applied_date, amount_received, next_renewal_date"),
      ]);
      setWeavers(w.data ?? []);
      setSchemes(s.data ?? []);
      setProducts(fp.data ?? []);
      setReceipts(yr.data ?? []);
      setDists(yd.data ?? []);
      setOrders(wo.data ?? []);
      setPayments(pay.data ?? []);
      setEnrollments(se.data ?? []);
      setLoading(false);
    })();
  }, [canAccess]);

  const weaverName = useMemo(() => {
    const m: Record<string, string> = {};
    weavers.forEach((w) => (m[w.id] = w.full_name));
    return m;
  }, [weavers]);

  const schemeName = useMemo(() => {
    const m: Record<string, string> = {};
    schemes.forEach((s) => (m[s.id] = s.name));
    return m;
  }, [schemes]);

  const matchWeaver = (id: string | null) => weaverId === "all" || id === weaverId;
  const matchProduct = (t: string | null) => productType === "all" || (t || "").toLowerCase() === productType.toLowerCase();

  const fProducts = useMemo(
    () => products.filter((p) => inRange(p.finished_on, from, to) && matchWeaver(p.weaver_id) && matchProduct(p.product_type || p.product)),
    [products, from, to, weaverId, productType],
  );
  const fReceipts = useMemo(() => receipts.filter((r) => inRange(r.received_on, from, to)), [receipts, from, to]);
  const fDists = useMemo(
    () => dists.filter((d) => inRange(d.distributed_on, from, to) && matchWeaver(d.weaver_id) && matchProduct(d.product_type)),
    [dists, from, to, weaverId, productType],
  );
  const fOrders = useMemo(
    () => orders.filter((o) => inRange(o.created_at, from, to) && matchWeaver(o.weaver_id) && matchProduct(o.product)),
    [orders, from, to, weaverId, productType],
  );
  const fPayments = useMemo(() => payments.filter((p) => inRange(p.paid_on, from, to) && matchWeaver(p.weaver_id)), [payments, from, to, weaverId]);
  const fEnrollments = useMemo(
    () => enrollments.filter((e) => inRange(e.applied_date, from, to) && matchWeaver(e.weaver_id) && (schemeId === "all" || e.scheme_id === schemeId)),
    [enrollments, from, to, weaverId, schemeId],
  );

  // Stage Mix (Production by Stage for Work Orders)
  const stageMix = useMemo(() => {
    const m: Record<string, number> = {
      "Ratnam (Winding)": 0,
      "Aasu (Warping)": 0,
      "Banda (Beaming)": 0,
      "Aachhu (Threading)": 0,
      "Maggam (Weaving)": 0,
      "Quality Check": 0,
      "Completed": 0,
    };
    fOrders.forEach((o) => {
      const st = o.stage || "weaving";
      if (st === "thread_winding") m["Ratnam (Winding)"]++;
      else if (st === "warp_preparation") m["Aasu (Warping)"]++;
      else if (st === "beam_preparation") m["Banda (Beaming)"]++;
      else if (st === "threading") m["Aachhu (Threading)"]++;
      else if (st === "weaving") m["Maggam (Weaving)"]++;
      else if (st === "quality_check") m["Quality Check"]++;
      else if (st === "completed") m["Completed"]++;
    });
    return Object.entries(m).map(([stage, count]) => ({ stage, count }));
  }, [fOrders]);

  // Stock per lot
  const stockByLot = useMemo(() => {
    const used: Record<string, number> = {};
    dists.forEach((d) => {
      if (d.yarn_receipt_id) used[d.yarn_receipt_id] = (used[d.yarn_receipt_id] || 0) + num(d.weight_kg);
    });
    return receipts.map((r): Row => ({
      ...r,
      used: used[r.id] || 0,
      remaining: Math.max(0, num(r.weight_kg) - (used[r.id] || 0)),
    }));
  }, [receipts, dists]);

  const totalStock = stockByLot.reduce((s, l) => s + l.remaining, 0);
  const lowStock = stockByLot.filter((l) => l.remaining > 0 && l.remaining <= LOW_STOCK_KG);

  const totalProduction = fProducts.reduce((s, p) => s + num(p.quantity), 0);
  const totalDistributedYarn = fDists.reduce((s, d) => s + num(d.weight_kg), 0);
  const activeWeavers = weavers.filter((w) => w.active).length;
  const totalPaid = fPayments.reduce((s, p) => s + num(p.amount), 0);
  const pendingPayOrders = fOrders.filter((o) => o.status === "completed" && !payments.some((p) => p.weaver_id === o.weaver_id && p.paid_on >= (o.delivery_date || "0000-01-01")));
  const beneficiaries = new Set(fEnrollments.filter((e) => e.status === "approved").map((e) => e.weaver_id)).size;

  const productionSeries = useMemo(() => {
    const m: Record<string, number> = {};
    fProducts.forEach((p) => {
      const k = periodKey(p.finished_on, period);
      m[k] = (m[k] || 0) + num(p.quantity);
    });
    return Object.entries(m).sort().map(([k, v]) => ({ k, v }));
  }, [fProducts, period]);

  const stockUsage = useMemo(() => {
    const m: Record<string, { k: string; received: number; distributed: number }> = {};
    fReceipts.forEach((r) => {
      const k = periodKey(r.received_on, period);
      m[k] = m[k] || { k, received: 0, distributed: 0 };
      m[k].received += num(r.weight_kg);
    });
    fDists.forEach((d) => {
      const k = periodKey(d.distributed_on, period);
      m[k] = m[k] || { k, received: 0, distributed: 0 };
      m[k].distributed += num(d.weight_kg);
    });
    return Object.values(m).sort((a, b) => a.k.localeCompare(b.k));
  }, [fReceipts, fDists, period]);

  const productMix = useMemo(() => {
    const m: Record<string, number> = {};
    fProducts.forEach((p) => {
      const k = p.product_type || p.product || "Cotton Saree";
      m[k] = (m[k] || 0) + num(p.quantity);
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [fProducts]);

  const paymentMix = useMemo(() => {
    const m: Record<string, number> = {};
    fPayments.forEach((p) => {
      const k = (p.payment_type || "weaver_payment").replace(/_/g, " ");
      m[k] = (m[k] || 0) + num(p.amount);
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [fPayments]);

  const productivity = useMemo(() => {
    const m: Record<string, { name: string; pieces: number; completed: number; yarn: number; earnings: number }> = {};
    const ensure = (id: string) => (m[id] = m[id] || { name: weaverName[id] || "Unassigned", pieces: 0, completed: 0, yarn: 0, earnings: 0 });
    fProducts.forEach((p) => p.weaver_id && (ensure(p.weaver_id).pieces += num(p.quantity)));
    fOrders.forEach((o) => o.weaver_id && o.status === "completed" && (ensure(o.weaver_id).completed += 1));
    fDists.forEach((d) => d.weaver_id && (ensure(d.weaver_id).yarn += num(d.weight_kg)));
    fPayments.forEach((p) => p.weaver_id && (ensure(p.weaver_id).earnings += num(p.amount)));
    return Object.values(m).sort((a, b) => b.pieces - a.pieces);
  }, [fProducts, fOrders, fDists, fPayments, weaverName]);

  const productTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.product_type && set.add(p.product_type));
    dists.forEach((d) => d.product_type && set.add(d.product_type));
    return [...set].sort();
  }, [products, dists]);

  if (!canAccess) {
    return (
      <div>
        <PageHeader title="Reports & Analytics" />
        <EmptyState title="Restricted section" description="Only administrators and society officers can view reports." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Cooperative-wide production, stock, weaver, payment and scheme reporting."
      />

      {/* Filters */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <Label className="text-xs font-bold text-slate-700">From Date</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 text-xs mt-1" />
          </div>
          <div>
            <Label className="text-xs font-bold text-slate-700">To Date</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 text-xs mt-1" />
          </div>
          <div>
            <Label className="text-xs font-bold text-slate-700">Weaver Filter</Label>
            <Select value={weaverId} onValueChange={setWeaverId}>
              <SelectTrigger className="h-10 text-xs mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All weavers ({weavers.length})</SelectItem>
                {weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-bold text-slate-700">Product Type</Label>
            <Select value={productType} onValueChange={setProductType}>
              <SelectTrigger className="h-10 text-xs mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All products</SelectItem>
                <SelectItem value="Cotton Saree">Cotton Saree</SelectItem>
                <SelectItem value="Pujari Vastram">Pujari Vastram</SelectItem>
                <SelectItem value="Mancha Cloth">Mancha Cloth</SelectItem>
                {productTypes.filter(t => !["Cotton Saree", "Pujari Vastram", "Mancha Cloth"].includes(t)).map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-bold text-slate-700">Government Scheme</Label>
            <Select value={schemeId} onValueChange={setSchemeId}>
              <SelectTrigger className="h-10 text-xs mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All schemes</SelectItem>
                {schemes.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-bold text-slate-700">Aggregation Period</Label>
            <Select value={period} onValueChange={(v) => setPeriod(v as any)}>
              <SelectTrigger className="h-10 text-xs mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Loading Indicator */}
      {loading ? (
        <Card className="p-12 text-center border-slate-200">
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-blue-700">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading real report data from database…
          </div>
        </Card>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Kpi icon={Users} label="Total Weavers" value={String(weavers.length)} hint={`${activeWeavers} active weavers`} tone="blue" />
            <Kpi icon={Boxes} label="Cotton Stock" value={`${totalStock.toFixed(1)} kg`} hint={`${lowStock.length} low stock lots`} tone="amber" />
            <Kpi icon={Share2} label="Yarn Issued" value={`${totalDistributedYarn.toFixed(1)} kg`} hint="to weavers" tone="indigo" />
            <Kpi icon={Activity} label="Work Orders" value={String(fOrders.length)} hint={`${fOrders.filter(o => o.status === 'in_progress').length} in progress`} tone="purple" />
            <Kpi icon={ShoppingBag} label="Finished Cotton" value={`${totalProduction} pcs`} hint="produced in range" tone="emerald" />
            <Kpi icon={Wallet} label="Total Payments" value={money(totalPaid)} hint={`${fPayments.length} payment records`} tone="blue" />
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 xl:grid-cols-2">
            {/* 1. Production Trend */}
            <Section title="Production Trend (Finished Pieces)">
              <div className="h-72">
                {productionSeries.length === 0 ? (
                  <EmptyState title="No data available yet" description="No finished product records match the selected date filters." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={productionSeries} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="k" fontSize={11} />
                      <YAxis fontSize={11} allowDecimals={false} />
                      <Tooltip formatter={(value: any) => [`${value} pcs`, "Production"]} />
                      <Line type="monotone" dataKey="v" name="Pieces" stroke="#1d4ed8" strokeWidth={3} dot={{ r: 4, fill: "#1d4ed8" }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Section>

            {/* 2. Stock Usage */}
            <Section title="Yarn Stock Usage (Received vs Issued kg)">
              <div className="h-72">
                {stockUsage.length === 0 ? (
                  <EmptyState title="No data available yet" description="No yarn receipts or distributions found." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockUsage} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="k" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip formatter={(value: any) => [`${value} kg`, ""]} />
                      <Legend />
                      <Bar dataKey="received" name="Received (kg)" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="distributed" name="Distributed (kg)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Section>

            {/* 3. Production by Stage */}
            <Section title="Production by Stage (Work Orders)">
              <div className="h-72">
                {stageMix.every((s) => s.count === 0) ? (
                  <EmptyState title="No data available yet" description="No active work orders in weaving stages." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stageMix} layout="vertical" margin={{ top: 10, right: 20, left: 40, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis type="number" fontSize={11} allowDecimals={false} />
                      <YAxis dataKey="stage" type="category" fontSize={10} width={120} />
                      <Tooltip formatter={(value: any) => [`${value} orders`, "Orders"]} />
                      <Bar dataKey="count" name="Work Orders" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Section>

            {/* 4. Product Distribution */}
            <Section title="Finished Product Type Distribution">
              <div className="h-72">
                {productMix.length === 0 ? (
                  <EmptyState title="No data available yet" description="No completed products found for the selected filters." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={productMix} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                        {productMix.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: any) => [`${value} pcs`, "Quantity"]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Section>

            {/* 5. Payment Distribution */}
            <Section title="Payment Type Breakdown">
              <div className="h-72">
                {paymentMix.length === 0 ? (
                  <EmptyState title="No data available yet" description="No payment records found." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={paymentMix} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                        {paymentMix.map((_, i) => <Cell key={i} fill={CHART_COLORS[(i + 2) % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, "Amount"]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Section>

            {/* 6. Scheme Beneficiaries */}
            <Section title="Government Scheme Applications & Status">
              <div className="h-72">
                {fEnrollments.length === 0 ? (
                  <EmptyState title="No data available yet" description="No government scheme enrollments match filters." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { name: "Approved", count: fEnrollments.filter(e => e.status === "approved").length },
                        { name: "Pending", count: fEnrollments.filter(e => e.status === "pending").length },
                        { name: "Rejected", count: fEnrollments.filter(e => e.status === "rejected").length },
                      ]}
                      margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis fontSize={11} allowDecimals={false} />
                      <Tooltip formatter={(value: any) => [`${value} applications`, "Count"]} />
                      <Bar dataKey="count" name="Applications" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Section>
          </div>

          {/* Detailed Tabular Data Reports */}
          <Tabs defaultValue="production" className="mt-6">
            <TabsList className="bg-slate-100 p-1 flex-wrap h-auto border border-slate-200">
              <TabsTrigger value="production" className="font-bold text-xs">Finished Production</TabsTrigger>
              <TabsTrigger value="raw" className="font-bold text-xs">Cotton Raw Materials</TabsTrigger>
              <TabsTrigger value="weavers" className="font-bold text-xs">Weavers & Productivity</TabsTrigger>
              <TabsTrigger value="payments" className="font-bold text-xs">Payments & Rates</TabsTrigger>
              <TabsTrigger value="schemes" className="font-bold text-xs">Government Schemes</TabsTrigger>
            </TabsList>

            {/* Production Tab */}
            <TabsContent value="production" className="mt-4 space-y-6">
              <ReportSection
                title={`${period[0].toUpperCase()}${period.slice(1)} Production Summary`}
                society={society}
                dateRange={range}
                filename={`production-${period}`}
                cols={["Period", "Finished Pieces Produced"]}
                rows={productionSeries.map((r) => [r.k, String(r.v)])}
                empty="No data available yet"
              />
              <ReportSection
                title="Finished Cotton Products Inventory"
                society={society}
                dateRange={range}
                filename="finished-products-detail"
                cols={["Date", "Product", "Type", "Quality Grade", "Weaver", "Quantity"]}
                rows={fProducts
                  .slice()
                  .sort((a, b) => String(b.finished_on).localeCompare(String(a.finished_on)))
                  .map((p) => [
                    p.finished_on || "—",
                    p.product,
                    p.product_type || "Cotton Saree",
                    p.quality_grade ? `Grade ${p.quality_grade}` : "—",
                    weaverName[p.weaver_id] || "—",
                    String(p.quantity || 1),
                  ])}
                empty="No data available yet"
              />
            </TabsContent>

            {/* Raw Material Tab */}
            <TabsContent value="raw" className="mt-4 space-y-6">
              <ReportSection
                title="Cotton Yarn Receipts (NHDC / Suppliers)"
                society={society}
                dateRange={range}
                filename="yarn-received"
                cols={["Date", "Supplier", "Lot Number", "Yarn Type", "Weight (kg)"]}
                rows={fReceipts.map((r) => [
                  r.received_on || "—",
                  r.supplier || "NHDC",
                  r.lot_number || r.invoice_no || "—",
                  r.yarn_type || "Cotton 80s",
                  num(r.weight_kg).toFixed(2),
                ])}
                empty="No data available yet"
              />
              <ReportSection
                title="Cotton Yarn Distributed to Weavers"
                society={society}
                dateRange={range}
                filename="yarn-distributed"
                cols={["Date", "Weaver", "Yarn Type", "Product Target", "Weight (kg)", "Status"]}
                rows={fDists.map((d) => [
                  d.distributed_on || "—",
                  weaverName[d.weaver_id] || "—",
                  d.yarn_type || "Cotton 80s",
                  d.product_type || "Cotton Saree",
                  num(d.weight_kg).toFixed(2),
                  d.status || "distributed",
                ])}
                empty="No data available yet"
              />
              <ReportSection
                title="Current Cotton Yarn Stock by Lot"
                society={society}
                dateRange={range}
                filename="stock-report"
                cols={["Lot Number", "Yarn Type", "Received (kg)", "Distributed (kg)", "Remaining Stock (kg)"]}
                rows={stockByLot.map((l) => [
                  l.lot_number || l.invoice_no || "—",
                  l.yarn_type || "Cotton 80s",
                  num(l.weight_kg).toFixed(2),
                  l.used.toFixed(2),
                  l.remaining.toFixed(2),
                ])}
                empty="No data available yet"
              />
              <Section
                title={`Low Cotton Stock Alert (≤ ${LOW_STOCK_KG} kg)`}
                action={
                  <ExportMenu
                    title={`Low Stock Report (<= ${LOW_STOCK_KG} kg)`}
                    society={society}
                    filename="low-stock-report"
                    cols={["Lot Number", "Yarn Type", "Remaining Stock (kg)"]}
                    rows={lowStock.map((l) => [l.lot_number || l.invoice_no || "—", l.yarn_type, l.remaining.toFixed(2)])}
                  />
                }
              >
                {lowStock.length === 0 ? (
                  <EmptyState title="All yarn lots healthy" description="No cotton yarn lot is below the low-stock threshold." />
                ) : (
                  <div className="space-y-2">
                    {lowStock.map((l) => (
                      <div key={l.id} className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
                        <span className="flex items-center gap-2 font-bold text-amber-950">
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                          Lot: {l.lot_number || l.invoice_no || "—"} • {l.yarn_type}
                        </span>
                        <Badge className="bg-amber-500 text-slate-950 font-bold">{l.remaining.toFixed(2)} kg left</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            </TabsContent>

            {/* Weavers Tab */}
            <TabsContent value="weavers" className="mt-4 space-y-6">
              <ReportSection
                title="Cooperative Weavers Roster"
                society={society}
                filename="weaver-roster"
                cols={["Weaver Code", "Full Name", "Status"]}
                rows={weavers.map((w) => [w.code, w.full_name, w.active ? "Active" : "Inactive"])}
                empty="No data available yet"
              />
              <ReportSection
                title="Weaver Production & Earnings Performance"
                society={society}
                dateRange={range}
                filename="weaver-productivity"
                cols={["Weaver", "Completed Orders", "Pieces Produced", "Yarn Issued (kg)", "Total Earnings"]}
                rows={productivity.map((p) => [p.name, String(p.completed), String(p.pieces), p.yarn.toFixed(2), money(p.earnings)])}
                empty="No data available yet"
              />
              <ReportSection
                title="Completed Work Orders"
                society={society}
                dateRange={range}
                filename="completed-work-orders"
                cols={["Order #", "Weaver", "Product", "Quantity", "Loom Progress"]}
                rows={fOrders.filter((o) => o.status === "completed").map((o) => [o.order_no, weaverName[o.weaver_id] || "—", o.product, String(o.quantity), `${o.progress}%`])}
                empty="No data available yet"
              />
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments" className="mt-4 space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Kpi icon={Wallet} label="Total Payments Disbursed" value={money(totalPaid)} tone="emerald" />
                <Kpi icon={Wallet} label="Transactions Recorded" value={String(fPayments.length)} tone="blue" />
                <Kpi icon={AlertTriangle} label="Completed Orders Awaiting Payment" value={String(pendingPayOrders.length)} tone="amber" />
              </div>
              <ReportSection
                title="Disbursed Weaver Payments Log"
                society={society}
                dateRange={range}
                filename="payments-report"
                cols={["Paid Date", "Weaver", "Payment Type", "Amount Disbursed"]}
                rows={fPayments
                  .slice()
                  .sort((a, b) => String(b.paid_on).localeCompare(String(a.paid_on)))
                  .map((p) => [p.paid_on || "—", weaverName[p.weaver_id] || "—", String(p.payment_type || "weaver_payment").replace(/_/g, " "), money(num(p.amount))])}
                empty="No data available yet"
              />
              <ReportSection
                title="Pending Unsettled Work Orders"
                society={society}
                dateRange={range}
                filename="pending-payments"
                cols={["Order #", "Weaver", "Product", "Quantity", "Delivery Date"]}
                rows={pendingPayOrders.map((o) => [o.order_no, weaverName[o.weaver_id] || "—", o.product, String(o.quantity), o.delivery_date || "—"])}
                empty="No data available yet"
              />
            </TabsContent>

            {/* Schemes Tab */}
            <TabsContent value="schemes" className="mt-4 space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Kpi icon={Landmark} label="Approved Enrollments" value={String(fEnrollments.filter((e) => e.status === "approved").length)} tone="emerald" />
                <Kpi icon={Landmark} label="Pending Review" value={String(fEnrollments.filter((e) => e.status === "pending").length)} tone="amber" />
                <Kpi icon={Wallet} label="Total Benefits Disbursed" value={money(fEnrollments.reduce((s, e) => s + num(e.amount_received), 0))} tone="purple" />
              </div>
              <ReportSection
                title="Government Scheme Applications & Disbursals"
                society={society}
                dateRange={range}
                filename="government-scheme-report"
                cols={["Application Date", "Scheme Name", "Weaver", "Eligibility", "Status", "Benefit Amount Received", "Next Renewal"]}
                rows={fEnrollments
                  .slice()
                  .sort((a, b) => String(b.applied_date).localeCompare(String(a.applied_date)))
                  .map((e) => [
                    e.applied_date || "—",
                    schemeName[e.scheme_id] || "Welfare Scheme",
                    weaverName[e.weaver_id] || "—",
                    e.eligible ? "Eligible" : "Not Eligible",
                    e.status,
                    money(num(e.amount_received)),
                    e.next_renewal_date || "—",
                  ])}
                empty="No data available yet"
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function ReportTable({ cols, rows, empty }: { cols: string[]; rows: (string | number)[][]; empty: string }) {
  if (rows.length === 0) return <EmptyState title={empty} description="No database records match the criteria." />;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader className="bg-slate-50">
          <TableRow>{cols.map((c) => <TableHead key={c} className="font-bold text-xs text-slate-700">{c}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(0, 200).map((r, i) => (
            <TableRow key={i} className="hover:bg-slate-50/80">
              {r.map((cell, j) => (
                <TableCell key={j} className={j === 0 ? "font-bold text-xs text-slate-900" : "text-xs text-slate-700"}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
