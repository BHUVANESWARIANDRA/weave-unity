import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Landmark } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/schemes")({
  head: () => ({ meta: [{ title: "Government Schemes — WeaveTrack" }] }),
  component: SchemesPage,
});

function SchemesPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ name: "", description: "", benefit_amount: 0, active: true });

  async function load() {
    const { data } = await supabase.from("govt_schemes").select("*").order("created_at", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("govt_schemes").insert({ ...form, created_by: userData.user?.id });
    if (error) return toast.error(error.message);
    toast.success("Scheme added"); setOpen(false); load();
  }

  return (
    <div>
      <PageHeader title="Government Schemes" description="Weaver welfare and subsidy programmes."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]"><Plus className="mr-1 h-4 w-4" />Add Scheme</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Government Scheme</DialogTitle></DialogHeader>
              <div className="grid gap-3">
                <div className="space-y-1.5"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Benefit amount (₹)</Label><Input type="number" value={form.benefit_amount} onChange={(e) => setForm({ ...form, benefit_amount: Number(e.target.value) })} /></div>
              </div>
              <DialogFooter><Button onClick={submit}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        } />
      {rows.length === 0 ? <EmptyState title="No schemes added yet" /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((s) => (
            <Card key={s.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Landmark className="h-5 w-5" /></div>
                  <CardTitle className="text-base">{s.name}</CardTitle>
                </div>
                <Badge className={s.active ? "bg-emerald-100 text-emerald-800" : "bg-muted"}>{s.active ? "Active" : "Inactive"}</Badge>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{s.description || "No description provided."}</p>
                {s.benefit_amount > 0 && (
                  <p className="mt-3 text-lg font-semibold text-[color:var(--accent-orange)]">₹{Number(s.benefit_amount).toLocaleString()}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
