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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Activity, Users, Boxes, Wallet, Landmark, Download, AlertTriangle,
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
const PIE_COLORS = ["var(--brand)", "var(--accent-orange)", "oklch(0.62 0.14 160)", "oklch(0.55 0.16 300)", "oklch(0.7 0.13 60)"];

type Row = Record<string, any>;

function inRange(date: string | null | undefined, from: string, to: string) {
  if (!date) return false;
  const d = date.slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

function num(v: any) {
  return Number(v || 0);
}

function money(v: number) {
  return `₹${num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function periodKey(date: string, period: "daily" | "weekly" | "monthly" | "yearly") {
  const d = date.slice(0, 10);
  if (period === "daily") return d;
  if (period === "yearly") return d.slice(0, 4);
  if (period === "monthly") return d.slice(0, 7);
  const dt = new Date(d + "T00:00:00Z");
  const day = dt.getUTCDay();
  dt.setUTCDate(dt.getUTCDate() - ((day + 6) % 7));
  return dt.toISOString().slice(0, 10);
}

function toCsv(rows: Row[], name: string) {
  if (rows.length === 0) return;
  const cols = Object.keys(rows[0]);
  const body = [cols.join(","), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function Kpi({ icon: Icon, label, value, hint }: { icon: any; label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="mt-0.5 truncate text-xl font-semibold">{value}</div>
          {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Report section with a table plus PDF / Excel / CSV export of the same data. */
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
  const canAccess = role === "admin" || role === "officer";

  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${today.slice(0, 4)}-01-01`;

  const [from, setFrom] = useState(yearStart);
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
      .then(({ data }) => setSociety(data?.society_name || ""));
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
        supabase.from("work_orders").select("id, order_no, product, quantity, status, progress, weaver_id, delivery_date, created_at"),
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
      const k = p.product_type || p.product || "Other";
      m[k] = (m[k] || 0) + num(p.quantity);
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [fProducts]);

  const paymentMix = useMemo(() => {
    const m: Record<string, number> = {};
    fPayments.forEach((p) => {
      const k = (p.payment_type || "other").replace(/_/g, " ");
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
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Cooperative-wide production, stock, weaver, payment and scheme reporting."
      />

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <Label className="text-xs">From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Weaver</Label>
            <Select value={weaverId} onValueChange={setWeaverId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All weavers</SelectItem>
                {weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Product type</Label>
            <Select value={productType} onValueChange={setProductType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All products</SelectItem>
                {productTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Scheme</Label>
            <Select value={schemeId} onValueChange={setSchemeId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All schemes</SelectItem>
                {schemes.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Period</Label>
            <Select value={period} onValueChange={(v) => setPeriod(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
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

      {/* KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Activity} label="Total Production" value={`${totalProduction} pcs`} hint="finished in range" />
        <Kpi icon={Users} label="Active Weavers" value={String(activeWeavers)} hint={`${weavers.length} registered`} />
        <Kpi icon={Boxes} label="Cotton Stock" value={`${totalStock.toFixed(1)} kg`} hint={`${lowStock.length} low lots`} />
        <Kpi icon={Wallet} label="Pending Payments" value={String(pendingPayOrders.length)} hint={`${money(totalPaid)} paid`} />
        <Kpi icon={Landmark} label="Scheme Beneficiaries" value={String(beneficiaries)} hint="approved weavers" />
      </div>

      {/* Charts */}
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Section title="Production Trend">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={productionSeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="k" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
                <Line type="monotone" dataKey="v" name="Pieces" stroke="var(--brand)" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Stock Usage (kg)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockUsage}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="k" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend />
                <Bar dataKey="received" name="Received" fill="var(--brand)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="distributed" name="Distributed" fill="var(--accent-orange)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Product Distribution">
          <div className="h-72">
            {productMix.length === 0 ? <EmptyState title="No production data in range" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={productMix} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>
                    {productMix.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Section>
        <Section title="Payment Distribution">
          <div className="h-72">
            {paymentMix.length === 0 ? <EmptyState title="No payments in range" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={paymentMix} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>
                    {paymentMix.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Section>
      </div>

      {/* Report categories */}
      <Tabs defaultValue="production">
        <TabsList className="flex-wrap">
          <TabsTrigger value="production">Production</TabsTrigger>
          <TabsTrigger value="raw">Raw Material</TabsTrigger>
          <TabsTrigger value="weavers">Weavers</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="schemes">Schemes</TabsTrigger>
        </TabsList>

        {/* Production */}
        <TabsContent value="production" className="mt-4 space-y-6">
          <ReportSection
            title={`${period[0].toUpperCase()}${period.slice(1)} Production Report`}
            society={society}
            dateRange={range}
            filename={`production-${period}`}
            cols={["Period", "Pieces produced"]}
            rows={productionSeries.map((r) => [r.k, String(r.v)])}
            empty="No production in the selected range."
          />
          <ReportSection
            title="Finished Products Detail"
            society={society}
            dateRange={range}
            cols={["Date", "Product", "Type", "Grade", "Weaver", "Qty"]}
            rows={fProducts
              .slice()
              .sort((a, b) => String(b.finished_on).localeCompare(String(a.finished_on)))
              .map((p) => [p.finished_on, p.product, p.product_type || "—", p.quality_grade || "—", weaverName[p.weaver_id] || "—", String(p.quantity)])}
            empty="No finished products in range."
          />
        </TabsContent>

        {/* Raw material */}
        <TabsContent value="raw" className="mt-4 space-y-6">
          <ReportSection
            title="Cotton Yarn Received"
            society={society}
            dateRange={range}
            filename="yarn-received"
            cols={["Date", "Supplier", "Lot", "Yarn type", "Weight (kg)"]}
            rows={fReceipts.map((r) => [r.received_on, r.supplier, r.lot_number || r.invoice_no || "—", r.yarn_type, num(r.weight_kg).toFixed(2)])}
            empty="No yarn received in range."
          />
          <ReportSection
            title="Yarn Distributed"
            society={society}
            dateRange={range}
            filename="yarn-distributed"
            cols={["Date", "Weaver", "Yarn type", "Product", "Weight (kg)", "Status"]}
            rows={fDists.map((d) => [d.distributed_on, weaverName[d.weaver_id] || "—", d.yarn_type, d.product_type || "—", num(d.weight_kg).toFixed(2), d.status || "—"])}
            empty="No distributions in range."
          />
          <ReportSection
            title="Stock Report — Current Stock by Lot"
            society={society}
            dateRange={range}
            filename="stock-report"
            cols={["Lot", "Yarn type", "Received (kg)", "Distributed (kg)", "Remaining (kg)"]}
            rows={stockByLot.map((l) => [l.lot_number || l.invoice_no || "—", l.yarn_type, num(l.weight_kg).toFixed(2), l.used.toFixed(2), l.remaining.toFixed(2)])}
            empty="No stock records."
          />
          <Section
            title={`Low Stock (≤ ${LOW_STOCK_KG} kg)`}
            action={
              <ExportMenu
                title={`Low Stock Report (<= ${LOW_STOCK_KG} kg)`}
                society={society}
                filename="low-stock-report"
                cols={["Lot", "Yarn type", "Remaining (kg)"]}
                rows={lowStock.map((l) => [l.lot_number || l.invoice_no || "—", l.yarn_type, l.remaining.toFixed(2)])}
              />
            }
          >
            {lowStock.length === 0 ? (
              <EmptyState title="All lots healthy" description="No lot is below the low-stock threshold." />
            ) : (
              <div className="space-y-2">
                {lowStock.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-lg border bg-amber-50 px-4 py-3 text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      {l.lot_number || l.invoice_no || "Lot"} · {l.yarn_type}
                    </span>
                    <Badge variant="outline">{l.remaining.toFixed(2)} kg left</Badge>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </TabsContent>

        {/* Weavers */}
        <TabsContent value="weavers" className="mt-4 space-y-6">
          <ReportSection
            title="Weaver Report — Active Weavers"
            society={society}
            filename="weaver-report"
            cols={["Code", "Name", "Status"]}
            rows={weavers.map((w) => [w.code, w.full_name, w.active ? "Active" : "Inactive"])}
            empty="No weavers registered."
          />
          <ReportSection
            title="Weaver Productivity & Earnings"
            society={society}
            dateRange={range}
            filename="weaver-productivity"
            cols={["Weaver", "Completed orders", "Pieces", "Yarn issued (kg)", "Earnings"]}
            rows={productivity.map((p) => [p.name, String(p.completed), String(p.pieces), p.yarn.toFixed(2), money(p.earnings)])}
            empty="No weaver activity in range."
          />
          <ReportSection
            title="Completed Work Orders"
            society={society}
            dateRange={range}
            filename="completed-work-orders"
            cols={["Order no", "Weaver", "Product", "Qty", "Progress"]}
            rows={fOrders.filter((o) => o.status === "completed").map((o) => [o.order_no, weaverName[o.weaver_id] || "—", o.product, String(o.quantity), `${o.progress}%`])}
            empty="No completed work orders in range."
          />
        </TabsContent>

        {/* Payments */}
        <TabsContent value="payments" className="mt-4 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi icon={Wallet} label="Total Paid" value={money(totalPaid)} />
            <Kpi icon={Wallet} label="Payments Recorded" value={String(fPayments.length)} />
            <Kpi icon={AlertTriangle} label="Awaiting Payment" value={String(pendingPayOrders.length)} hint="completed orders unpaid" />
          </div>
          <ReportSection
            title="Payments Report — Paid"
            society={society}
            dateRange={range}
            filename="payments-report"
            cols={["Date", "Weaver", "Type", "Amount"]}
            rows={fPayments
              .slice()
              .sort((a, b) => String(b.paid_on).localeCompare(String(a.paid_on)))
              .map((p) => [p.paid_on, weaverName[p.weaver_id] || "—", String(p.payment_type).replace(/_/g, " "), money(num(p.amount))])}
            empty="No payments in range."
          />
          <ReportSection
            title="Pending Payments (completed orders without matching payment)"
            society={society}
            dateRange={range}
            filename="pending-payments"
            cols={["Order no", "Weaver", "Product", "Qty", "Delivery date"]}
            rows={pendingPayOrders.map((o) => [o.order_no, weaverName[o.weaver_id] || "—", o.product, String(o.quantity), o.delivery_date || "—"])}
            empty="Nothing pending."
          />
          <ReportSection
            title={`${period[0].toUpperCase()}${period.slice(1)} Payments Summary`}
            society={society}
            dateRange={range}
            filename={`payments-${period}`}
            cols={["Period", "Amount"]}
            rows={Object.entries(
              fPayments.reduce<Record<string, number>>((m, p) => {
                const k = periodKey(p.paid_on, period);
                m[k] = (m[k] || 0) + num(p.amount);
                return m;
              }, {}),
            ).sort().map(([k, v]) => [k, money(v)])}
            empty="No payments in range."
          />
        </TabsContent>

        {/* Schemes */}
        <TabsContent value="schemes" className="mt-4 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi icon={Landmark} label="Approved" value={String(fEnrollments.filter((e) => e.status === "approved").length)} />
            <Kpi icon={Landmark} label="Pending" value={String(fEnrollments.filter((e) => e.status === "pending").length)} />
            <Kpi icon={Wallet} label="Benefits Received" value={money(fEnrollments.reduce((s, e) => s + num(e.amount_received), 0))} />
          </div>
          <ReportSection
            title="Government Scheme Report — Applications"
            society={society}
            dateRange={range}
            filename="government-scheme-report"
            cols={["Applied", "Scheme", "Weaver", "Eligible", "Status", "Amount", "Renewal"]}
            rows={fEnrollments
              .slice()
              .sort((a, b) => String(b.applied_date).localeCompare(String(a.applied_date)))
              .map((e) => [
                e.applied_date,
                schemeName[e.scheme_id] || "—",
                weaverName[e.weaver_id] || "—",
                e.eligible ? "Yes" : "No",
                e.status,
                money(num(e.amount_received)),
                e.next_renewal_date || "—",
              ])}
            empty="No scheme applications in range."
          />
          <ReportSection
            title="Benefits by Scheme"
            society={society}
            dateRange={range}
            filename="scheme-benefits"
            cols={["Scheme", "Approved", "Pending", "Benefits"]}
            rows={schemes.map((s) => {
              const rows = fEnrollments.filter((e) => e.scheme_id === s.id);
              return [
                s.name,
                String(rows.filter((r) => r.status === "approved").length),
                String(rows.filter((r) => r.status === "pending").length),
                money(rows.reduce((sum, r) => sum + num(r.amount_received), 0)),
              ];
            })}
            empty="No schemes configured."
          />
        </TabsContent>

      </Tabs>

      {loading && <p className="mt-6 text-center text-sm text-muted-foreground">Loading report data…</p>}
    </div>
  );
}

function ReportTable({ cols, rows, empty }: { cols: string[]; rows: (string | number)[][]; empty: string }) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>{cols.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(0, 200).map((r, i) => (
            <TableRow key={i}>{r.map((cell, j) => <TableCell key={j} className={j === 0 ? "font-medium" : ""}>{cell}</TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
