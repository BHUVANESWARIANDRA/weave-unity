import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Share2, Search, Package, ClipboardList, Clock, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";
import { sanitizeUuid, isValidUuid, formatUuidError } from "@/lib/uuid";
import { sendNotification } from "@/lib/notifications";

export const Route = createFileRoute("/_authenticated/yarn-distributions")({
  head: () => ({ meta: [{ title: "Yarn Distribution — WeaveTrack" }] }),
  component: DistributionsPage,
});

const PRODUCT_TYPES = ["Cotton Saree (కాటన్ చీర)", "Pattu Saree (పట్టు చీర)", "Cotton Panchalu (కాటన్ పంచలు)", "Pujari Vastram"] as const;

type Distribution = {
  id: string;
  distributed_on: string;
  weaver_id: string;
  yarn_type: string;
  weight_kg: number;
  product_type: string | null;
  expected_quantity: number | null;
  expected_completion_date: string | null;
  status: string;
  remarks: string | null;
  work_order_id: string | null;
  yarn_receipt_id: string | null;
  weavers: { full_name: string } | null;
  yarn_receipts: { lot_number: string | null; yarn_type: string } | null;
};

type Lot = {
  id: string;
  lot_number: string | null;
  yarn_type: string;
  weight_kg: number;
  received_on: string;
};

const emptyForm = {
  weaver_id: "",
  yarn_receipt_id: "",
  weight_kg: "" as string,
  product_type: "Cotton Saree (కాటన్ చీర)",
  expected_quantity: "" as string,
  expected_completion_date: "",
  remarks: "",
};

function DistributionsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const canManage = role === "admin" || role === "officer";
  const { t, language } = useLanguage();

  const [rows, setRows] = useState<Distribution[]>([]);
  const [weavers, setWeavers] = useState<{ id: string; full_name: string }[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [form, setForm] = useState(emptyForm);

  async function load() {
    if (!user?.id) return;
    const userId = user.id;
    setLoading(true);
    let myWeaverId: string | null = null;
    if (user && role === "weaver") {
      const { data: wRec } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      myWeaverId = wRec?.id || null;
    }

    let distQuery = supabase
      .from("yarn_distributions")
      .select("*, weavers(full_name), yarn_receipts(lot_number, yarn_type)")
      .order("distributed_on", { ascending: false });

    // Weaver can only view their own yarn distributions
    if (role === "weaver") {
      if (myWeaverId) {
        distQuery = distQuery.eq("weaver_id", myWeaverId);
      } else {
        // Fallback: If not linked yet, match by user_id
        const { data: allMyWeavers } = await supabase.from("weavers").select("id").eq("user_id", userId);
        const ids = (allMyWeavers || []).map((w) => w.id);
        if (ids.length > 0) {
          distQuery = distQuery.in("weaver_id", ids);
        }
      }
    }

    const [d, w, l] = await Promise.all([
      distQuery,
      canManage ? supabase.from("weavers").select("id, full_name").eq("active", true).order("full_name") : Promise.resolve({ data: [] }),
      canManage ? supabase.from("yarn_receipts").select("id, lot_number, yarn_type, weight_kg, received_on").order("received_on", { ascending: false }) : Promise.resolve({ data: [] }),
    ]);
    if (d.error) toast.error(d.error.message);
    const list = (d.data ?? []) as Distribution[];
    setRows(list);
    setWeavers((w.data ?? []) as any[]);
    setLots((l.data ?? []) as Lot[]);
    const u: Record<string, number> = {};
    for (const r of list) {
      if (r.yarn_receipt_id) u[r.yarn_receipt_id] = (u[r.yarn_receipt_id] ?? 0) + Number(r.weight_kg || 0);
    }
    setUsage(u);
    setLoading(false);
  }
  useEffect(() => { load(); }, [user, role]);

  const selectedLot = lots.find((l) => l.id === form.yarn_receipt_id);
  const available = selectedLot ? Number(selectedLot.weight_kg) - (usage[selectedLot.id] ?? 0) : 0;

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = rows.filter((r) => r.distributed_on === today).length;
    const totalKg = rows.reduce((s, r) => s + Number(r.weight_kg || 0), 0);
    const active = rows.filter((r) => r.status === "in_progress").length;
    const pending = rows.filter((r) => r.status === "assigned").length;
    return { todayCount, totalKg, active, pending };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (productFilter !== "all" && r.product_type !== productFilter) return false;
      if (!q) return true;
      return [
        r.weavers?.full_name, r.yarn_receipts?.lot_number, r.yarn_type,
        r.product_type, r.remarks, r.distributed_on,
      ].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rows, query, statusFilter, productFilter]);

  async function submit() {
    const sanitizedWeaverId = sanitizeUuid(form.weaver_id);
    const sanitizedLotId = sanitizeUuid(form.yarn_receipt_id);

    if (!sanitizedWeaverId) return toast.error(t("selectValidWeaver"));
    if (!sanitizedLotId) return toast.error(language === "te" ? "నూలు లాట్ ఎంచుకోండి" : "Select a yarn lot");

    const qty = Number(form.weight_kg);
    if (!qty || qty <= 0) return toast.error("Quantity must be greater than 0");
    if (qty > available) return toast.error(`Only ${available.toFixed(2)} kg available in this lot`);
    if (!form.product_type) return toast.error("Select a product type");
    const expected = form.expected_quantity ? Number(form.expected_quantity) : null;

    setSaving(true);
    const { error } = await supabase.from("yarn_distributions").insert({
      weaver_id: sanitizedWeaverId,
      yarn_receipt_id: sanitizedLotId,
      yarn_type: selectedLot?.yarn_type || "Cotton Yarn",
      weight_kg: qty,
      product_type: form.product_type,
      expected_quantity: expected,
      expected_completion_date: form.expected_completion_date || null,
      remarks: form.remarks.trim() || null,
      status: "assigned",
      distributed_on: new Date().toISOString().slice(0, 10),
      created_by: user?.id,
    });
    setSaving(false);

    if (error) return toast.error(formatUuidError(error.message, language));

    toast.success(language === "te" ? "నూలు వితరణ నమోదు కాబడింది!" : "Yarn assigned — work order created");

    // Notify target Weaver
    const assignedWeaver = weavers.find((w) => w.id === sanitizedWeaverId);
    sendNotification({
      userId: assignedWeaver?.id,
      title: "New Yarn Distributed",
      body: `${qty} kg ${selectedLot?.yarn_type || "Cotton Yarn"} assigned to you for ${form.product_type || "weaving"}.`,
      category: "yarn_received",
      link: "/yarn-distributions",
    });

    // Check if remaining lot stock is low (<= 25 kg)
    const remainingAfter = available - qty;
    if (remainingAfter <= 25) {
      sendNotification({
        roleTarget: "officer",
        title: "Low Yarn Stock Warning",
        body: `Stock for lot ${selectedLot?.lot_number || "Yarn Lot"} is low (${remainingAfter.toFixed(1)} kg remaining).`,
        category: "low_stock",
        link: "/raw-materials",
      });
    }

    setOpen(false);
    setForm(emptyForm);
    load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("yarnDistribution")}
        description={t("appDesc")}
        actions={
          canManage && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-700 hover:bg-blue-800 text-white font-bold shadow-md">
                  <Plus className="mr-1.5 h-4 w-4" /> {t("issueYarn")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                  <DialogTitle>{t("issueYarn")}</DialogTitle>
                  <DialogDescription>Allocate yarn from a lot to a weaver and auto-create a work order.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("roleWeaver")}>
                    <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                      <SelectTrigger><SelectValue placeholder={t("selectValidWeaver")} /></SelectTrigger>
                      <SelectContent>
                        {weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Yarn Lot">
                    <Select value={form.yarn_receipt_id} onValueChange={(v) => setForm({ ...form, yarn_receipt_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Choose lot" /></SelectTrigger>
                      <SelectContent>
                        {lots.map((l) => {
                          const avail = Number(l.weight_kg) - (usage[l.id] ?? 0);
                          return (
                            <SelectItem key={l.id} value={l.id} disabled={avail <= 0}>
                              {(l.lot_number || "—")} · {avail.toFixed(2)} kg left
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Material Name">
                    <Input readOnly value={selectedLot?.yarn_type || ""} placeholder="Auto-filled from lot" />
                  </Field>
                  <Field label="Available Stock (kg)">
                    <Input readOnly value={selectedLot ? available.toFixed(2) : ""} />
                  </Field>
                  <Field label="Quantity to Issue (kg)">
                    <Input type="number" min="0" step="0.01" value={form.weight_kg}
                      onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
                  </Field>
                  <Field label="Product Type">
                    <Select value={form.product_type} onValueChange={(v) => setForm({ ...form, product_type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PRODUCT_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Expected Quantity (pieces)">
                    <Input type="number" min="0" value={form.expected_quantity}
                      onChange={(e) => setForm({ ...form, expected_quantity: e.target.value })} />
                  </Field>
                  <Field label="Expected Completion Date">
                    <Input type="date" value={form.expected_completion_date}
                      onChange={(e) => setForm({ ...form, expected_completion_date: e.target.value })} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Remarks">
                      <Textarea rows={3} value={form.remarks}
                        onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
                  <Button onClick={submit} disabled={saving} className="bg-blue-700 hover:bg-blue-800 text-white font-bold">{saving ? "Saving…" : t("save")}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Share2 className="h-5 w-5" />} label="Today's Distributions" value={stats.todayCount.toString()} tone="brand" />
        <StatCard icon={<Package className="h-5 w-5" />} label="Total Yarn Distributed"
          value={`${stats.totalKg.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`} tone="accent" />
        <StatCard icon={<ClipboardList className="h-5 w-5" />} label="Active Work Orders" value={stats.active.toString()} tone="muted" />
        <StatCard icon={<Clock className="h-5 w-5" />} label="Pending Work Orders" value={stats.pending.toString()} tone="muted" />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <CardTitle className="text-base font-bold">{t("yarnDistribution")}</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} className="pl-9 text-xs h-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No distributions yet" description={t("appDesc")} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>{t("roleWeaver")}</TableHead>
                    <TableHead>Yarn Lot</TableHead>
                    <TableHead className="text-right">Qty (kg)</TableHead>
                    <TableHead>Product Type</TableHead>
                    <TableHead className="text-right">Expected Pieces</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs">{r.distributed_on}</TableCell>
                      <TableCell className="font-bold text-slate-900">{r.weavers?.full_name || "—"}</TableCell>
                      <TableCell className="font-mono text-xs font-bold text-blue-700">{r.yarn_receipts?.lot_number || "—"}</TableCell>
                      <TableCell className="text-right font-extrabold text-slate-900">{Number(r.weight_kg).toLocaleString()}</TableCell>
                      <TableCell>{r.product_type || "—"}</TableCell>
                      <TableCell className="text-right font-bold">{r.expected_quantity ?? "—"}</TableCell>
                      <TableCell><StatusChip status={r.status} /></TableCell>
                      <TableCell className="text-right">
                        {r.work_order_id ? (
                          <Button asChild variant="ghost" size="sm" className="text-blue-700 font-bold text-xs">
                            <Link to="/production"><ExternalLink className="mr-1 h-3.5 w-3.5" />View</Link>
                          </Button>
                        ) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs font-semibold">{label}</Label>{children}</div>;
}

function StatusChip({ status }: { status: string }) {
  const map: Record<string, string> = {
    assigned: "bg-blue-100 text-blue-800",
    in_progress: "bg-amber-100 text-amber-800",
    completed: "bg-emerald-100 text-emerald-800",
  };
  const label = status === "in_progress" ? "In Progress" : status.charAt(0).toUpperCase() + status.slice(1);
  return <Badge variant="secondary" className={map[status] || ""}>{label}</Badge>;
}

function StatCard({
  icon, label, value, tone,
}: { icon: React.ReactNode; label: string; value: string; tone: "brand" | "accent" | "muted" }) {
  const toneClass =
    tone === "brand" ? "bg-blue-100 text-blue-700"
    : tone === "accent" ? "bg-amber-100 text-amber-800"
    : "bg-slate-100 text-slate-700";
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl font-bold ${toneClass}`}>{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</div>
          <div className="text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
