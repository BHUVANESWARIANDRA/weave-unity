import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Package, Search, Boxes, Calendar } from "lucide-react";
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
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";

export const Route = createFileRoute("/_authenticated/raw-materials")({
  head: () => ({ meta: [{ title: "Raw Materials — WeaveTrack" }] }),
  component: RawMaterialsPage,
});

type Receipt = {
  id: string;
  yarn_type: string;
  supplier: string;
  lot_number: string | null;
  weight_kg: number;
  received_on: string;
  notes: string | null;
};

const empty = {
  yarn_type: "Cotton Yarn (పత్తి నూలు)",
  supplier: "NHDC",
  lot_number: "",
  weight_kg: "" as string,
  received_on: new Date().toISOString().slice(0, 10),
  notes: "",
};

function RawMaterialsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const canManage = role === "admin" || role === "officer";
  const { t, language } = useLanguage();

  const [rows, setRows] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(empty);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("yarn_receipts")
      .select("id, yarn_type, supplier, lot_number, weight_kg, received_on, notes")
      .order("received_on", { ascending: false });
    if (error) toast.error(error.message);
    setRows((data ?? []) as Receipt[]);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const totalStock = useMemo(
    () => rows.reduce((s, r) => s + Number(r.weight_kg || 0), 0),
    [rows],
  );
  const last30 = useMemo(() => {
    const cutoff = Date.now() - 30 * 86400000;
    return rows.filter((r) => new Date(r.received_on).getTime() >= cutoff)
      .reduce((s, r) => s + Number(r.weight_kg || 0), 0);
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.yarn_type, r.supplier, r.lot_number, r.notes, r.received_on]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [rows, query]);

  async function submit() {
    const weight = Number(form.weight_kg);
    if (!form.yarn_type.trim()) return toast.error(language === "te" ? "మటీరియల్ పేరు అవసరం" : "Material name is required");
    if (!form.supplier.trim()) return toast.error(language === "te" ? "సరఫరాదారు పేరు అవసరం" : "Supplier is required");
    if (!weight || weight <= 0) return toast.error(language === "te" ? "పరిమాణం 0 కంటే ఎక్కువ ఉండాలి" : "Quantity must be greater than 0");

    setSaving(true);
    const { error } = await supabase.from("yarn_receipts").insert({
      yarn_type: form.yarn_type.trim(),
      supplier: form.supplier.trim(),
      lot_number: form.lot_number.trim() || null,
      weight_kg: weight,
      received_on: form.received_on,
      notes: form.notes.trim() || null,
      created_by: user?.id,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(language === "te" ? "నూలు నిల్వ విజయవంతంగా నమోదు కాబడింది!" : "Raw material recorded — stock updated!");
    setOpen(false);
    setForm(empty);
    load();
  }

  const stockText = `${t("rawMaterials")}: ${totalStock.toLocaleString()} kg.`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("rawMaterials")}
        description={t("appDesc")}
        actions={
          canManage && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-700 hover:bg-blue-800 text-white font-bold shadow-md">
                  <Plus className="mr-1.5 h-4 w-4" /> {t("yarnReceipts")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>{t("yarnReceipts")}</DialogTitle>
                  <DialogDescription>Log a new cotton yarn receipt. Stock updates automatically.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={language === "te" ? "మటీరియల్ పేరు" : "Material name"}>
                    <Input value={form.yarn_type} onChange={(e) => setForm({ ...form, yarn_type: e.target.value })} />
                  </Field>
                  <Field label={language === "te" ? "సరఫరాదారు" : "Supplier"}>
                    <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
                  </Field>
                  <Field label={language === "te" ? "లాట్ నంబర్" : "Lot number"}>
                    <Input value={form.lot_number} placeholder="e.g. NHDC-2026-018"
                      onChange={(e) => setForm({ ...form, lot_number: e.target.value })} />
                  </Field>
                  <Field label={language === "te" ? "పరిమాణం (కిలోలు)" : "Quantity (kg)"}>
                    <Input type="number" min="0" step="0.01" value={form.weight_kg}
                      onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
                  </Field>
                  <Field label={language === "te" ? "అందుకున్న తేదీ" : "Received date"}>
                    <Input type="date" value={form.received_on}
                      onChange={(e) => setForm({ ...form, received_on: e.target.value })} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label={language === "te" ? "గమనికలు" : "Remarks"}>
                      <Textarea rows={3} value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
                  <Button onClick={submit} disabled={saving} className="bg-blue-700 text-white font-bold">{saving ? "Saving…" : t("save")}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={<Boxes className="h-5 w-5" />} label={language === "te" ? "మొత్తం పత్తి నూలు నిల్వ" : "Current cotton yarn stock"}
          value={`${totalStock.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`}
          hint="Sum of all received lots" tone="brand" speakText={stockText} />
        <StatCard icon={<Calendar className="h-5 w-5" />} label={language === "te" ? "గత 30 రోజులలో పొందినది" : "Received in last 30 days"}
          value={`${last30.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`}
          hint="Rolling 30-day intake" tone="accent" />
        <StatCard icon={<Package className="h-5 w-5" />} label={language === "te" ? "లాట్ నంబర్లు" : "Total lots recorded"}
          value={rows.length.toString()} hint="Across all suppliers" tone="muted" />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-bold">{language === "te" ? "నూలు నిల్వ చరిత్ర" : "Stock History"}</CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search")} className="pl-9 text-xs h-9" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={rows.length === 0 ? "No raw materials recorded yet" : "No records match your search"}
                description={rows.length === 0 ? "Click Add Raw Material to log your first NHDC yarn receipt." : "Try a different lot number, supplier or material name."} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Lot #</TableHead>
                    <TableHead className="text-right">Qty (kg)</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs">{r.received_on}</TableCell>
                      <TableCell className="font-bold text-slate-900">{r.yarn_type}</TableCell>
                      <TableCell>{r.supplier}</TableCell>
                      <TableCell className="font-mono text-xs font-bold text-blue-700">{r.lot_number || "—"}</TableCell>
                      <TableCell className="text-right font-extrabold text-slate-900">{Number(r.weight_kg).toLocaleString()}</TableCell>
                      <TableCell className="max-w-xs truncate text-slate-500">{r.notes || "—"}</TableCell>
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

function StatCard({
  icon, label, value, hint, tone, speakText
}: { icon: React.ReactNode; label: string; value: string; hint?: string; tone: "brand" | "accent" | "muted"; speakText?: string }) {
  const toneClass =
    tone === "brand" ? "bg-blue-100 text-blue-700"
    : tone === "accent" ? "bg-amber-100 text-amber-800"
    : "bg-slate-100 text-slate-700";
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl font-bold ${toneClass}`}>{icon}</div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</div>
            <div className="text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5">{value}</div>
            {hint && <div className="text-[11px] text-slate-400">{hint}</div>}
          </div>
        </div>
        {speakText && <ReadAloudButton text={speakText} />}
      </CardContent>
    </Card>
  );
}
