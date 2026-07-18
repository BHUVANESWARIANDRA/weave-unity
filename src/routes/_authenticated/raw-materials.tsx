import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Package, Search, Boxes, Calendar } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles } from "@/hooks/use-auth";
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
  yarn_type: "Cotton Yarn",
  supplier: "NHDC",
  lot_number: "",
  weight_kg: "" as string,
  received_on: new Date().toISOString().slice(0, 10),
  notes: "",
};

function RawMaterialsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const canManage = roles.includes("admin") || roles.includes("officer");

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
    if (!form.yarn_type.trim()) return toast.error("Material name is required");
    if (!form.supplier.trim()) return toast.error("Supplier is required");
    if (!weight || weight <= 0) return toast.error("Quantity must be greater than 0");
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
    toast.success("Raw material recorded — stock updated");
    setOpen(false);
    setForm(empty);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Raw Materials"
        description="Receive cotton yarn from NHDC and track lot-wise stock."
        actions={
          canManage && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]">
                  <Plus className="mr-1 h-4 w-4" /> Add Raw Material
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Add Raw Material</DialogTitle>
                  <DialogDescription>Log a new cotton yarn receipt. Stock updates automatically.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Material name">
                    <Input value={form.yarn_type} onChange={(e) => setForm({ ...form, yarn_type: e.target.value })} />
                  </Field>
                  <Field label="Supplier">
                    <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
                  </Field>
                  <Field label="Lot number">
                    <Input value={form.lot_number} placeholder="e.g. NHDC-2026-018"
                      onChange={(e) => setForm({ ...form, lot_number: e.target.value })} />
                  </Field>
                  <Field label="Quantity (kg)">
                    <Input type="number" min="0" step="0.01" value={form.weight_kg}
                      onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
                  </Field>
                  <Field label="Received date">
                    <Input type="date" value={form.received_on}
                      onChange={(e) => setForm({ ...form, received_on: e.target.value })} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Remarks">
                      <Textarea rows={3} value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : "Save receipt"}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={<Boxes className="h-5 w-5" />} label="Current cotton yarn stock"
          value={`${totalStock.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`}
          hint="Sum of all received lots" tone="brand" />
        <StatCard icon={<Calendar className="h-5 w-5" />} label="Received in last 30 days"
          value={`${last30.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`}
          hint="Rolling 30-day intake" tone="accent" />
        <StatCard icon={<Package className="h-5 w-5" />} label="Total lots recorded"
          value={rows.length.toString()} hint="Across all suppliers" tone="muted" />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Stock History</CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by lot, supplier, material…" className="pl-9" />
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
                      <TableCell className="whitespace-nowrap">{r.received_on}</TableCell>
                      <TableCell className="font-medium">{r.yarn_type}</TableCell>
                      <TableCell>{r.supplier}</TableCell>
                      <TableCell className="font-mono text-xs">{r.lot_number || "—"}</TableCell>
                      <TableCell className="text-right font-semibold">{Number(r.weight_kg).toLocaleString()}</TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">{r.notes || "—"}</TableCell>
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
  return <div className="space-y-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}

function StatCard({
  icon, label, value, hint, tone,
}: { icon: React.ReactNode; label: string; value: string; hint?: string; tone: "brand" | "accent" | "muted" }) {
  const toneClass =
    tone === "brand" ? "bg-primary/10 text-primary"
    : tone === "accent" ? "bg-[color:var(--accent-orange)]/15 text-[color:var(--accent-orange)]"
    : "bg-muted text-foreground";
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${toneClass}`}>{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-muted-foreground">{label}</div>
          <div className="text-2xl font-semibold tracking-tight">{value}</div>
          {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
        </div>
      </CardContent>
    </Card>
  );
}
