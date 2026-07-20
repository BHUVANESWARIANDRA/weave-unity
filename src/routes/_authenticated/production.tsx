import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Check, Loader2, Circle } from "lucide-react";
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
import { StatusBadge } from "./dashboard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: "Production Tracking — WeaveTrack" }] }),
  component: ProductionPage,
});

type Status = "pending" | "in_progress" | "completed";

const STAGE_FLOW = [
  { key: "assigned", label: "Cotton Yarn Assigned" },
  { key: "ratnam", label: "Ratnam" },
  { key: "aasu", label: "Aasu" },
  { key: "banda", label: "Banda" },
  { key: "aachhu", label: "Aachhu" },
  { key: "handloom", label: "Handloom Weaving" },
  { key: "finished", label: "Finished Product" },
] as const;

function ProductionPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const readOnly = role === "government";
  const isStaff = role === "admin" || role === "officer";

  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [form, setForm] = useState<{ order_no: string; product: string; quantity: number; weaver_id: string; delivery_date: string; status: Status }>({
    order_no: "", product: "", quantity: 1, weaver_id: "", delivery_date: "", status: "pending",
  });

  async function load() {
    const [{ data: o }, { data: w }] = await Promise.all([
      supabase.from("work_orders").select("*, weavers(full_name)").order("created_at", { ascending: false }),
      supabase.from("weavers").select("id, full_name").eq("active", true),
    ]);
    setRows(o ?? []); setWeavers(w ?? []);
    if (o && o.length && !selectedId) setSelectedId(o[0].id);
  }
  useEffect(() => { load(); }, []);

  async function loadStages(orderId: string) {
    const { data } = await supabase.from("production_stages").select("*").eq("work_order_id", orderId);
    setStages(data ?? []);
  }
  useEffect(() => { if (selectedId) loadStages(selectedId); }, [selectedId]);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("work_orders").insert({
      order_no: form.order_no, product: form.product, quantity: form.quantity, status: form.status,
      weaver_id: form.weaver_id || null, delivery_date: form.delivery_date || null, created_by: userData.user?.id,
    });
    if (error) return toast.error(error.message);
    toast.success("Work order created"); setOpen(false); load();
  }

  async function updateStatus(id: string, status: Status) {
    const { error } = await supabase.from("work_orders").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  }

  async function updateStage(stageId: string, status: Status, remarks?: string) {
    const patch: any = { status, remarks };
    if (status === "completed") patch.completed_at = new Date().toISOString();
    const { error } = await supabase.from("production_stages").update(patch).eq("id", stageId);
    if (error) return toast.error(error.message);
    toast.success("Stage updated");
    if (selectedId) loadStages(selectedId);
  }

  const selected = useMemo(() => rows.find((r) => r.id === selectedId), [rows, selectedId]);
  const orderedStages = useMemo(() => {
    const m = new Map(stages.map((s) => [s.stage, s]));
    return STAGE_FLOW.map((f) => ({ ...f, row: m.get(f.key) }));
  }, [stages]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={role === "weaver" ? "My Work Orders" : role === "government" ? "Production Reports" : "Production Tracking"}
        description="Track handloom production through every workflow stage."
        actions={isStaff && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />New Work Order</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Work Order</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Order #</Label><Input value={form.order_no} onChange={(e) => setForm({ ...form, order_no: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Product</Label><Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Quantity</Label><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
                <div className="space-y-1.5"><Label>Delivery date</Label><Input type="date" value={form.delivery_date} onChange={(e) => setForm({ ...form, delivery_date: e.target.value })} /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label>Assign weaver</Label>
                  <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Choose weaver" /></SelectTrigger>
                    <SelectContent>{weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button onClick={submit}>Create</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      />

      {rows.length === 0 ? (
        <EmptyState title="No work orders yet" description={isStaff ? "Create your first work order to allocate production." : "You have no work orders yet."} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader><CardTitle>{selected ? `Workflow — ${selected.order_no}` : "Workflow"}</CardTitle></CardHeader>
            <CardContent>
              {!selected ? <p className="text-sm text-muted-foreground">Select a work order below.</p> : (
                <StageTimeline stages={orderedStages} canEdit={!readOnly} onUpdate={updateStage} />
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Order Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {selected ? (
                <>
                  <Row k="Product" v={selected.product} />
                  <Row k="Quantity" v={String(selected.quantity)} />
                  <Row k="Weaver" v={selected.weavers?.full_name || "—"} />
                  <Row k="Delivery" v={selected.delivery_date || "—"} />
                  <Row k="Status" v={<StatusBadge status={selected.status} />} />
                </>
              ) : <p className="text-muted-foreground">No selection</p>}
            </CardContent>
          </Card>
        </div>
      )}

      {rows.length > 0 && (
        <Card><CardHeader><CardTitle>All Work Orders</CardTitle></CardHeader>
          <CardContent className="p-0 overflow-x-auto"><Table>
            <TableHeader><TableRow>
              <TableHead>Order #</TableHead><TableHead>Product</TableHead><TableHead>Weaver</TableHead>
              <TableHead>Qty</TableHead><TableHead>Delivery</TableHead><TableHead>Status</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>{rows.map((r) => (
              <TableRow key={r.id} className={cn("cursor-pointer", selectedId === r.id && "bg-muted/50")} onClick={() => setSelectedId(r.id)}>
                <TableCell className="font-medium">{r.order_no}</TableCell>
                <TableCell>{r.product}</TableCell>
                <TableCell>{r.weavers?.full_name || "—"}</TableCell>
                <TableCell>{r.quantity}</TableCell>
                <TableCell>{r.delivery_date || "—"}</TableCell>
                <TableCell><StatusBadge status={r.status} /></TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  {isStaff && (
                    <Select value={r.status} onValueChange={(v) => updateStatus(r.id, v as Status)}>
                      <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></CardContent>
        </Card>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b pb-2 last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

function StageTimeline({ stages, canEdit, onUpdate }: {
  stages: { key: string; label: string; row: any }[];
  canEdit: boolean;
  onUpdate: (id: string, status: Status, remarks?: string) => void;
}) {
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  return (
    <ol className="space-y-3">
      {stages.map((s, i) => {
        const row = s.row;
        const status: Status = (row?.status as Status) || "pending";
        const done = status === "completed";
        const inProg = status === "in_progress";
        return (
          <li key={s.key} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className={cn("flex h-9 w-9 items-center justify-center rounded-full ring-4",
                done ? "bg-primary text-primary-foreground ring-primary/15" :
                inProg ? "bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)] ring-orange-200" :
                "bg-muted text-muted-foreground ring-muted")}>
                {done ? <Check className="h-4 w-4" /> : inProg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Circle className="h-4 w-4" />}
              </div>
              {i < stages.length - 1 && <div className={cn("mt-1 h-full min-h-8 w-0.5", done ? "bg-primary" : "bg-muted")} />}
            </div>
            <div className="flex-1 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{s.label}</div>
                  {row?.completed_at && <div className="text-[11px] text-muted-foreground">Completed {new Date(row.completed_at).toLocaleDateString()}</div>}
                </div>
                {canEdit && row && (
                  <div className="flex items-center gap-2">
                    <Select value={status} onValueChange={(v) => onUpdate(row.id, v as Status, remarks[row.id] ?? row.remarks ?? undefined)}>
                      <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              {canEdit && row && (
                <Textarea placeholder="Officer / weaver remarks" defaultValue={row.remarks ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value;
                    if (v !== (row.remarks ?? "")) {
                      setRemarks((r) => ({ ...r, [row.id]: v }));
                      onUpdate(row.id, status, v);
                    }
                  }}
                  className="mt-2 h-16 text-xs" />
              )}
              {!canEdit && row?.remarks && <p className="mt-1 text-xs text-muted-foreground">{row.remarks}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
