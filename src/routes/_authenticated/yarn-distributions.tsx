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
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ weaver_id: "", yarn_type: "Cotton", weight_kg: 0, purpose: "", distributed_on: new Date().toISOString().slice(0, 10) });

  async function load() {
    const [{ data: d }, { data: w }] = await Promise.all([
      supabase.from("yarn_distributions").select("*, weavers(full_name)").order("distributed_on", { ascending: false }),
      supabase.from("weavers").select("id, full_name").eq("active", true),
    ]);
    setRows(d ?? []); setWeavers(w ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("yarn_distributions").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Distribution recorded"); setOpen(false); load();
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
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label>Yarn type</Label><Input value={form.yarn_type} onChange={(e) => setForm({ ...form, yarn_type: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label>Weight (kg)</Label><Input type="number" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })} /></div>
                </div>
                <div className="space-y-1.5"><Label>Purpose</Label><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={form.distributed_on} onChange={(e) => setForm({ ...form, distributed_on: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No distributions yet" /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Weaver</TableHead><TableHead>Yarn</TableHead><TableHead>Weight (kg)</TableHead><TableHead>Purpose</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.distributed_on}</TableCell>
              <TableCell>{r.weavers?.full_name}</TableCell>
              <TableCell>{r.yarn_type}</TableCell>
              <TableCell className="font-medium">{r.weight_kg}</TableCell>
              <TableCell className="text-muted-foreground">{r.purpose || "—"}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
