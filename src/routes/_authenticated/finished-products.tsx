import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "./dashboard";

export const Route = createFileRoute("/_authenticated/finished-products")({
  head: () => ({ meta: [{ title: "Finished Products — WeaveTrack" }] }),
  component: FinishedProductsPage,
});

const PRODUCT_TYPES = ["Cotton Saree", "Pujari Vastram", "Mancha Cloth", "Other"] as const;
const GRADES = ["A", "B", "C"] as const;

function FinishedProductsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const isStaff = role === "admin" || role === "officer";

  const [rows, setRows] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [fType, setFType] = useState<string>("all");
  const [fGrade, setFGrade] = useState<string>("all");
  const [fDate, setFDate] = useState<string>("");

  const [form, setForm] = useState({
    work_order_id: "",
    weaver_id: "",
    weaver_name: "",
    product_type: "Cotton Saree",
    product: "",
    quantity: 1,
    quality_grade: "A",
    finished_on: new Date().toISOString().slice(0, 10),
    remarks: "",
  });

  async function load() {
    const [{ data: fp }, { data: wos }] = await Promise.all([
      supabase.from("finished_products")
        .select("*, weavers(full_name), work_orders(order_no)")
        .order("finished_on", { ascending: false }),
      supabase.from("work_orders")
        .select("id, order_no, product, quantity, weaver_id, status, weavers(full_name)")
        .eq("status", "completed")
        .order("updated_at", { ascending: false }),
    ]);
    setRows(fp ?? []);
    // Pending collection = completed work orders with no finished_products record yet
    const collected = new Set((fp ?? []).map((r: any) => r.work_order_id).filter(Boolean));
    setPending((wos ?? []).filter((w: any) => !collected.has(w.id)));
  }
  useEffect(() => { load(); }, []);

  function pickWorkOrder(id: string) {
    const wo = pending.find((w) => w.id === id);
    if (!wo) return;
    setForm((f) => ({
      ...f,
      work_order_id: id,
      weaver_id: wo.weaver_id || "",
      weaver_name: wo.weavers?.full_name || "—",
      product: wo.product || f.product,
      quantity: wo.quantity || f.quantity,
    }));
  }

  async function submit() {
    if (!form.work_order_id) return toast.error("Select a work order");
    if (!form.product.trim()) return toast.error("Product name is required");
    if (!form.quantity || form.quantity <= 0) return toast.error("Quantity must be > 0");
    const { error } = await supabase.from("finished_products").insert({
      work_order_id: form.work_order_id,
      weaver_id: form.weaver_id || null,
      product_type: form.product_type,
      product: form.product,
      quantity: form.quantity,
      quality_grade: form.quality_grade,
      finished_on: form.finished_on,
      remarks: form.remarks || null,
      received_by: user?.id ?? null,
      created_by: user?.id ?? null,
      status: "in_stock",
    });
    if (error) return toast.error(error.message);
    // Mark work order as collected (uses existing 'completed' status; append a note event)
    await supabase.from("work_order_events").insert({
      work_order_id: form.work_order_id,
      event: "collected",
      note: `Received ${form.quantity} × ${form.product} (Grade ${form.quality_grade})`,
      created_by: user?.id ?? null,
    });
    toast.success("Product received & added to inventory");
    setOpen(false);
    setForm((f) => ({ ...f, work_order_id: "", weaver_id: "", weaver_name: "", product: "", quantity: 1, remarks: "" }));
    load();
  }

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const receivedToday = rows.filter((r) => r.finished_on === today).length;
    const byType = (t: string) => rows.filter((r) => (r.product_type || r.product || "").toLowerCase().includes(t.toLowerCase()))
      .reduce((s, r) => s + Number(r.quantity || 0), 0);
    return {
      receivedToday,
      sarees: byType("saree"),
      vastram: byType("vastram"),
      mancha: byType("mancha"),
      pending: pending.length,
    };
  }, [rows, pending]);

  const filtered = useMemo(() => rows.filter((r) => {
    if (fType !== "all" && r.product_type !== fType) return false;
    if (fGrade !== "all" && r.quality_grade !== fGrade) return false;
    if (fDate && r.finished_on !== fDate) return false;
    if (q) {
      const s = q.toLowerCase();
      if (!(`${r.product} ${r.weavers?.full_name ?? ""} ${r.work_orders?.order_no ?? ""}`.toLowerCase().includes(s))) return false;
    }
    return true;
  }), [rows, q, fType, fGrade, fDate]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finished Products"
        description="Collect completed products from weavers and manage inventory."
        actions={isStaff && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]">
                <Plus className="mr-1 h-4 w-4" />Receive Product
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle>Receive Finished Product</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Work Order</Label>
                  <Select value={form.work_order_id} onValueChange={pickWorkOrder}>
                    <SelectTrigger><SelectValue placeholder={pending.length ? "Select completed work order" : "No pending collections"} /></SelectTrigger>
                    <SelectContent>
                      {pending.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.order_no} — {w.product} ({w.weavers?.full_name || "—"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Weaver</Label><Input value={form.weaver_name} readOnly className="bg-muted" /></div>
                <div className="space-y-1.5">
                  <Label>Product Type</Label>
                  <Select value={form.product_type} onValueChange={(v) => setForm({ ...form, product_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PRODUCT_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2"><Label>Product Name</Label>
                  <Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} placeholder="e.g. Cotton Saree — Red border" />
                </div>
                <div className="space-y-1.5"><Label>Quantity</Label>
                  <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Quality Grade</Label>
                  <Select value={form.quality_grade} onValueChange={(v) => setForm({ ...form, quality_grade: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{GRADES.map((g) => <SelectItem key={g} value={g}>Grade {g}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Received Date</Label>
                  <Input type="date" value={form.finished_on} onChange={(e) => setForm({ ...form, finished_on: e.target.value })} />
                </div>
                <div className="space-y-1.5"><Label>Received By</Label>
                  <Input value={user?.email ?? ""} readOnly className="bg-muted" />
                </div>
                <div className="space-y-1.5 sm:col-span-2"><Label>Remarks</Label>
                  <Textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional notes" />
                </div>
              </div>
              <DialogFooter><Button onClick={submit}>Receive & Add to Inventory</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Received Today" value={stats.receivedToday} />
        <StatCard label="Cotton Sarees" value={stats.sarees} />
        <StatCard label="Pujari Vastram" value={stats.vastram} />
        <StatCard label="Mancha Cloth" value={stats.mancha} />
        <StatCard label="Pending Collection" value={stats.pending} accent />
      </div>

      {isStaff && pending.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Awaiting Collection</CardTitle></CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Order #</TableHead><TableHead>Weaver</TableHead><TableHead>Product</TableHead><TableHead>Qty</TableHead><TableHead />
              </TableRow></TableHeader>
              <TableBody>
                {pending.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">{w.order_no}</TableCell>
                    <TableCell>{w.weavers?.full_name || "—"}</TableCell>
                    <TableCell>{w.product}</TableCell>
                    <TableCell>{w.quantity}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => { pickWorkOrder(w.id); setOpen(true); }}>
                        <PackageCheck className="mr-1 h-4 w-4" />Receive
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Inventory History</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product / weaver" className="h-9 w-56 pl-8" />
            </div>
            <Select value={fType} onValueChange={setFType}>
              <SelectTrigger className="h-9 w-40"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {PRODUCT_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={fGrade} onValueChange={setFGrade}>
              <SelectTrigger className="h-9 w-32"><SelectValue placeholder="Grade" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grades</SelectItem>
                {GRADES.map((g) => <SelectItem key={g} value={g}>Grade {g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className="h-9 w-40" />
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {filtered.length === 0 ? (
            <EmptyState title="No finished products yet" description="Received products will appear here." />
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Date</TableHead><TableHead>Weaver</TableHead><TableHead>Product</TableHead>
                <TableHead>Type</TableHead><TableHead>Qty</TableHead><TableHead>Quality</TableHead><TableHead>Status</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.finished_on}</TableCell>
                    <TableCell>{r.weavers?.full_name || "—"}</TableCell>
                    <TableCell className="font-medium">{r.product}</TableCell>
                    <TableCell>{r.product_type || "—"}</TableCell>
                    <TableCell>{r.quantity}</TableCell>
                    <TableCell>{r.quality_grade ? <Badge variant="outline">Grade {r.quality_grade}</Badge> : "—"}</TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className={`mt-1 text-2xl font-semibold ${accent ? "text-[color:var(--accent-orange)]" : ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}
