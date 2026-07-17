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

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments — WeaveTrack" }] }),
  component: PaymentsPage,
});

function PaymentsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ weaver_id: "", amount: 0, status: "pending", note: "", paid_on: "" });

  async function load() {
    const [{ data: p }, { data: w }] = await Promise.all([
      supabase.from("payments").select("*, weavers(full_name)").order("created_at", { ascending: false }),
      supabase.from("weavers").select("id, full_name").eq("active", true),
    ]);
    setRows(p ?? []); setWeavers(w ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("payments").insert({ ...form, paid_on: form.paid_on || null, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Payment recorded"); setOpen(false); load();
  }

  const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  const paid = rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.amount || 0), 0);

  return (
    <div>
      <PageHeader title="Payments" description="Weaver payouts and outstanding balances."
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
                  <div className="space-y-1.5"><Label>Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5"><Label>Paid on</Label><Input type="date" value={form.paid_on} onChange={(e) => setForm({ ...form, paid_on: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Note</Label><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total" value={`₹${total.toLocaleString()}`} />
        <SummaryCard label="Paid" value={`₹${paid.toLocaleString()}`} tone="emerald" />
        <SummaryCard label="Outstanding" value={`₹${(total - paid).toLocaleString()}`} tone="orange" />
      </div>

      {rows.length === 0 ? <EmptyState title="No payments recorded" /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Weaver</TableHead><TableHead>Amount</TableHead><TableHead>Paid on</TableHead>
            <TableHead>Note</TableHead><TableHead>Status</TableHead>
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.weavers?.full_name}</TableCell>
              <TableCell>₹{Number(r.amount).toLocaleString()}</TableCell>
              <TableCell>{r.paid_on || "—"}</TableCell>
              <TableCell className="text-muted-foreground">{r.note || "—"}</TableCell>
              <TableCell><StatusBadge status={r.status} /></TableCell>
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
