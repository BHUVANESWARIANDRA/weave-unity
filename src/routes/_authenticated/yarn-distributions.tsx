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

export const Route = createFileRoute("/_authenticated/yarn-distributions")({
  head: () => ({ meta: [{ title: "Yarn Distribution — WeaveTrack" }] }),
  component: DistributionsPage,
});

function DistributionsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ weaver_id: "", yarn_receipt_id: "", quantity_kg: 0, distributed_on: new Date().toISOString().slice(0, 10) });

  async function load() {
    const [{ data: d }, { data: w }, { data: y }] = await Promise.all([
      supabase.from("yarn_distributions").select("*, weavers(full_name), yarn_receipts(color, yarn_type)").order("distributed_on", { ascending: false }),
      supabase.from("weavers").select("id, full_name").eq("active", true),
      supabase.from("yarn_receipts").select("id, color, yarn_type, quantity_kg").order("received_on", { ascending: false }),
    ]);
    setRows(d ?? []); setWeavers(w ?? []); setReceipts(y ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("yarn_distributions").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Distribution recorded");
    setOpen(false); load();
  }

  return (
    <div>
      <PageHeader title="Yarn Distribution" description="Allocate yarn stock to weavers for production."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />New Distribution</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Distribute Yarn</DialogTitle></DialogHeader>
              <div className="grid gap-3">
                <div className="space-y-1.5"><Label>Weaver</Label>
                  <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select weaver" /></SelectTrigger>
                    <SelectContent>{weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Yarn lot</Label>
                  <Select value={form.yarn_receipt_id} onValueChange={(v) => setForm({ ...form, yarn_receipt_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select yarn lot" /></SelectTrigger>
                    <SelectContent>{receipts.map((y) => <SelectItem key={y.id} value={y.id}>{y.yarn_type} • {y.color} • {y.quantity_kg}kg</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label>Quantity (kg)</Label><Input type="number" value={form.quantity_kg} onChange={(e) => setForm({ ...form, quantity_kg: Number(e.target.value) })} /></div>
                  <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={form.distributed_on} onChange={(e) => setForm({ ...form, distributed_on: e.target.value })} /></div>
                </div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No distributions yet" /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Weaver</TableHead><TableHead>Yarn</TableHead><TableHead>Qty (kg)</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.distributed_on}</TableCell>
              <TableCell>{r.weavers?.full_name}</TableCell>
              <TableCell>{r.yarn_receipts?.yarn_type} • {r.yarn_receipts?.color}</TableCell>
              <TableCell className="font-medium">{r.quantity_kg}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
