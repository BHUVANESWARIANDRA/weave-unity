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
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments — WeaveTrack" }] }),
  component: PaymentsPage,
});

type PayType = "weaver_payment" | "advance" | "govt_incentive";

function PaymentsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ weaver_id: string; amount: number; payment_type: PayType; notes: string; paid_on: string }>({
    weaver_id: "", amount: 0, payment_type: "weaver_payment", notes: "", paid_on: new Date().toISOString().slice(0, 10),
  });

  async function load() {
    const [{ data: p }, { data: w }] = await Promise.all([
      supabase.from("payments").select("*, weavers(full_name)").order("paid_on", { ascending: false }),
      supabase.from("weavers").select("id, full_name").eq("active", true),
    ]);
    setRows(p ?? []); setWeavers(w ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    if (!form.weaver_id) return toast.error("Please select a weaver");
    if (!form.amount || form.amount <= 0) return toast.error("Enter a valid amount");
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("payments").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Payment recorded"); setOpen(false);
    setForm({ weaver_id: "", amount: 0, payment_type: "weaver_payment", notes: "", paid_on: new Date().toISOString().slice(0, 10) });
    load();
  }

  const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  const wages = rows.filter((r) => r.payment_type === "weaver_payment").reduce((s, r) => s + Number(r.amount || 0), 0);
  const advances = rows.filter((r) => r.payment_type === "advance").reduce((s, r) => s + Number(r.amount || 0), 0);

  return (
    <div>
      <PageHeader title="Payments" description="Weaver payouts and payment history."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />Record Payment</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Payment Entry</DialogTitle></DialogHeader>
              <div className="grid gap-3">
                <div className="space-y-1.5"><Label>Weaver</Label>
                  <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select weaver" /></SelectTrigger>
                    <SelectContent>{weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label>Amount (₹)</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
                  <div className="space-y-1.5"><Label>Type</Label>
                    <Select value={form.payment_type} onValueChange={(v) => setForm({ ...form, payment_type: v as PayType })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weaver_payment">Weaver Payment</SelectItem>
                        <SelectItem value="advance">Advance</SelectItem>
                        <SelectItem value="govt_incentive">Govt Incentive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5"><Label>Paid on</Label><Input type="date" value={form.paid_on} onChange={(e) => setForm({ ...form, paid_on: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Notes</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total Paid" value={`₹${total.toLocaleString()}`} />
        <SummaryCard label="Wages" value={`₹${wages.toLocaleString()}`} tone="emerald" />
        <SummaryCard label="Advances" value={`₹${advances.toLocaleString()}`} tone="orange" />
      </div>

      {rows.length === 0 ? <EmptyState title="No payments recorded" /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Weaver</TableHead><TableHead>Amount</TableHead><TableHead>Paid on</TableHead>
            <TableHead>Notes</TableHead><TableHead>Type</TableHead>
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.weavers?.full_name}</TableCell>
              <TableCell>₹{Number(r.amount).toLocaleString()}</TableCell>
              <TableCell>{r.paid_on}</TableCell>
              <TableCell className="text-muted-foreground">{r.notes || "—"}</TableCell>
              <TableCell><Badge className="bg-primary/10 text-primary capitalize">{r.payment_type}</Badge></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: string; tone?: "emerald" | "orange" }) {
  const color = tone === "emerald" ? "text-emerald-600" : tone === "orange" ? "text-[color:var(--accent-orange)]" : "text-foreground";
  return (
    <Card><CardContent className="p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${color}`}>{value}</p>
    </CardContent></Card>
  );
}
