import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "./dashboard";

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: "Production Tracking — WeaveTrack" }] }),
  component: ProductionPage,
});

type Status = "pending" | "in_progress" | "completed";

function ProductionPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ order_no: string; product: string; quantity: number; weaver_id: string; delivery_date: string; status: Status }>({
    order_no: "", product: "", quantity: 1, weaver_id: "", delivery_date: "", status: "pending",
  });

  async function load() {
    const [{ data: o }, { data: w }] = await Promise.all([
      supabase.from("work_orders").select("*, weavers(full_name)").order("created_at", { ascending: false }),
      supabase.from("weavers").select("id, full_name").eq("active", true),
    ]);
    setRows(o ?? []); setWeavers(w ?? []);
  }
  useEffect(() => { load(); }, []);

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

  return (
    <div>
      <PageHeader title="Production Tracking" description="Manage work orders across weavers and looms."
        actions={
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
        } />
      {rows.length === 0 ? <EmptyState title="No work orders yet" description="Create your first work order to allocate production." /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Order #</TableHead><TableHead>Product</TableHead><TableHead>Weaver</TableHead>
            <TableHead>Qty</TableHead><TableHead>Delivery</TableHead><TableHead>Status</TableHead><TableHead />
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.order_no}</TableCell>
              <TableCell>{r.product}</TableCell>
              <TableCell>{r.weavers?.full_name || "—"}</TableCell>
              <TableCell>{r.quantity}</TableCell>
              <TableCell>{r.delivery_date || "—"}</TableCell>
              <TableCell><StatusBadge status={r.status} /></TableCell>
              <TableCell>
                <Select value={r.status} onValueChange={(v) => updateStatus(r.id, v as Status)}>
                  <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
