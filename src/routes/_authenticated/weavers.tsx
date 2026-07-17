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
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/weavers")({
  head: () => ({ meta: [{ title: "Weavers — WeaveTrack" }] }),
  component: WeaversPage,
});

function WeaversPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ full_name: "", code: "", phone: "", address: "" });

  async function load() {
    const { data } = await supabase.from("weavers").select("*").order("full_name");
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { error } = await supabase.from("weavers").insert(form);
    if (error) return toast.error(error.message);
    toast.success("Weaver added"); setOpen(false); load();
  }

  return (
    <div>
      <PageHeader title="Weavers" description="Manage weaver profiles for your cooperative."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />Add Weaver</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Weaver</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Full name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Weaver code</Label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="WVR-001" /></div>
                <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No weavers yet" description="Add your first cooperative member." /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Phone</TableHead>
            <TableHead>Address</TableHead><TableHead>Status</TableHead>
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-mono text-xs">{r.code}</TableCell>
              <TableCell className="font-medium">{r.full_name}</TableCell>
              <TableCell>{r.phone || "—"}</TableCell>
              <TableCell>{r.address || "—"}</TableCell>
              <TableCell><Badge className={r.active ? "bg-emerald-100 text-emerald-800" : "bg-muted text-foreground"}>{r.active ? "Active" : "Inactive"}</Badge></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
