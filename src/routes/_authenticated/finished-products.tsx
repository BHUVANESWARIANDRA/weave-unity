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
import { StatusBadge } from "./dashboard";

export const Route = createFileRoute("/_authenticated/finished-products")({
  head: () => ({ meta: [{ title: "Finished Products — WeaveTrack" }] }),
  component: FinishedProductsPage,
});

function FinishedProductsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ product: "", quantity: 1, finished_on: new Date().toISOString().slice(0, 10) });

  async function load() {
    const { data } = await supabase.from("finished_products").select("*, weavers(full_name)").order("finished_on", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("finished_products").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Product recorded"); setOpen(false); load();
  }

  async function dispatch(id: string) {
    const to = window.prompt("Dispatch to (party name)?");
    if (!to) return;
    const { error } = await supabase.from("finished_products").update({ status: "dispatched", dispatched_to: to, dispatched_on: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  }

  return (
    <div>
      <PageHeader title="Finished Products" description="Ready-to-dispatch inventory from your looms."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />Add Product</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Finished Product</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2"><Label>Product</Label><Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} placeholder="Cotton Saree" /></div>
                <div className="space-y-1.5"><Label>Quantity</Label><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
                <div className="space-y-1.5"><Label>Finished on</Label><Input type="date" value={form.finished_on} onChange={(e) => setForm({ ...form, finished_on: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No finished products yet" /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Product</TableHead><TableHead>Weaver</TableHead><TableHead>Qty</TableHead>
            <TableHead>Finished</TableHead><TableHead>Status</TableHead><TableHead>Dispatched to</TableHead><TableHead />
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.product}</TableCell>
              <TableCell>{r.weavers?.full_name || "—"}</TableCell>
              <TableCell>{r.quantity}</TableCell>
              <TableCell>{r.finished_on}</TableCell>
              <TableCell><StatusBadge status={r.status} /></TableCell>
              <TableCell>{r.dispatched_to || "—"}</TableCell>
              <TableCell>{r.status !== "dispatched" && <Button size="sm" variant="outline" onClick={() => dispatch(r.id)}>Dispatch</Button>}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
