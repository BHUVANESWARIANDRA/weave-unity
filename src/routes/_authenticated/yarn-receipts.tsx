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

export const Route = createFileRoute("/_authenticated/yarn-receipts")({
  head: () => ({ meta: [{ title: "Receive Cotton Yarn — WeaveTrack" }] }),
  component: YarnReceiptsPage,
});

function YarnReceiptsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ supplier: "NHDC", yarn_type: "Cotton", yarn_count: "40s", weight_kg: 0, invoice_no: "", notes: "", received_on: new Date().toISOString().slice(0, 10) });

  async function load() {
    const { data } = await supabase.from("yarn_receipts").select("*").order("received_on", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("yarn_receipts").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Yarn receipt recorded"); setOpen(false); load();
  }

  return (
    <div>
      <PageHeader title="Receive Cotton Yarn" description="Record incoming yarn shipments from NHDC and suppliers."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />New Receipt</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Record Yarn Receipt</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Supplier"><Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></Field>
                <Field label="Yarn type"><Input value={form.yarn_type} onChange={(e) => setForm({ ...form, yarn_type: e.target.value })} /></Field>
                <Field label="Yarn count"><Input value={form.yarn_count} onChange={(e) => setForm({ ...form, yarn_count: e.target.value })} /></Field>
                <Field label="Weight (kg)"><Input type="number" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })} /></Field>
                <Field label="Invoice #"><Input value={form.invoice_no} onChange={(e) => setForm({ ...form, invoice_no: e.target.value })} /></Field>
                <Field label="Received on"><Input type="date" value={form.received_on} onChange={(e) => setForm({ ...form, received_on: e.target.value })} /></Field>
                <div className="sm:col-span-2"><Field label="Notes"><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save receipt</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No yarn receipts yet" description="Log your first NHDC yarn arrival to start tracking stock." /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Supplier</TableHead><TableHead>Type</TableHead>
            <TableHead>Count</TableHead><TableHead>Weight (kg)</TableHead><TableHead>Invoice</TableHead>
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.received_on}</TableCell><TableCell>{r.supplier}</TableCell>
              <TableCell>{r.yarn_type}</TableCell><TableCell>{r.yarn_count || "—"}</TableCell>
              <TableCell className="font-medium">{r.weight_kg}</TableCell><TableCell>{r.invoice_no || "—"}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}
