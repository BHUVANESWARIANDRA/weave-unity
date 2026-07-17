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
  const [form, setForm] = useState<any>({ full_name: "", phone: "", village: "", loom_no: "", specialization: "", active: true });

  async function load() {
    const { data } = await supabase.from("weavers").select("*").order("full_name");
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("weavers").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Weaver added"); setOpen(false); load();
  }

  return (
    <div>
      <PageHeader title="Weavers" description="Manage weaver profiles, looms and specialisations."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />Add Weaver</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Weaver</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2"><Label>Full name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Village</Label><Input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Loom #</Label><Input value={form.loom_no} onChange={(e) => setForm({ ...form, loom_no: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Specialisation</Label><Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No weavers yet" description="Add your first cooperative member." /> : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Village</TableHead>
            <TableHead>Loom</TableHead><TableHead>Specialisation</TableHead><TableHead>Status</TableHead>
          </TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.full_name}</TableCell>
              <TableCell>{r.phone || "—"}</TableCell>
              <TableCell>{r.village || "—"}</TableCell>
              <TableCell>{r.loom_no || "—"}</TableCell>
              <TableCell>{r.specialization || "—"}</TableCell>
              <TableCell><Badge className={r.active ? "bg-emerald-100 text-emerald-800" : "bg-muted text-foreground"}>{r.active ? "Active" : "Inactive"}</Badge></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
