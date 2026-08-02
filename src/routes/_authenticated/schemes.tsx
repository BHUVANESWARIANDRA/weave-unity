import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Landmark, Users, CheckCircle2, Clock, IndianRupee, Search, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/schemes")({
  head: () => ({
    meta: [
      { title: "Government Schemes — WeaveTrack" },
      { name: "description", content: "Track welfare, insurance, pension and subsidy schemes for registered handloom weavers." },
      { property: "og:title", content: "Government Schemes — WeaveTrack" },
      { property: "og:description", content: "Manage weaver scheme applications, approvals, benefits and renewals." },
    ],
  }),
  component: SchemesPage,
});

type Scheme = { id: string; name: string; description: string | null; category: string | null; benefit_amount: number | null; active: boolean };
type Weaver = { id: string; full_name: string; code: string; user_id: string | null; active: boolean };
type Enrollment = {
  id: string; scheme_id: string; weaver_id: string; eligible: boolean; applied_date: string;
  status: "pending" | "approved" | "rejected"; amount_received: number; next_renewal_date: string | null;
  remarks: string | null; enrolled_on: string;
};

const STATUS_STYLE: Record<string, string> = {
  approved: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-800",
};

function inr(n: number) {
  return `₹${(n || 0).toLocaleString("en-IN")}`;
}

function Kpi({ icon: Icon, label, value, hint }: { icon: any; label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

function SchemesPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const canEdit = role === "admin" || role === "officer";

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [weavers, setWeavers] = useState<Weaver[]>([]);
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [schemeFilter, setSchemeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    weaver_id: "", scheme_id: "", eligible: "yes",
    applied_date: new Date().toISOString().slice(0, 10),
    amount_received: "", next_renewal_date: "", remarks: "",
  });

  async function load() {
    const [s, w, e] = await Promise.all([
      supabase.from("govt_schemes").select("*").order("name"),
      supabase.from("weavers").select("id, full_name, code, user_id, active").order("full_name"),
      supabase.from("scheme_enrollments").select("*").order("applied_date", { ascending: false }),
    ]);
    setSchemes((s.data as Scheme[]) ?? []);
    setWeavers((w.data as Weaver[]) ?? []);
    setRows((e.data as Enrollment[]) ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const schemeById = useMemo(() => Object.fromEntries(schemes.map((s) => [s.id, s])), [schemes]);
  const weaverById = useMemo(() => Object.fromEntries(weavers.map((w) => [w.id, w])), [weavers]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (schemeFilter !== "all" && r.scheme_id !== schemeFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (from && r.applied_date < from) return false;
      if (to && r.applied_date > to) return false;
      if (q) {
        const hay = `${weaverById[r.weaver_id]?.full_name ?? ""} ${weaverById[r.weaver_id]?.code ?? ""} ${schemeById[r.scheme_id]?.name ?? ""} ${r.remarks ?? ""}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [rows, q, schemeFilter, statusFilter, from, to, weaverById, schemeById]);

  const eligibleWeavers = useMemo(() => weavers.filter((w) => w.active).length, [weavers]);
  const approved = rows.filter((r) => r.status === "approved").length;
  const pending = rows.filter((r) => r.status === "pending").length;
  const totalBenefits = rows.reduce((sum, r) => sum + Number(r.amount_received || 0), 0);

  async function submit() {
    if (!form.weaver_id || !form.scheme_id) return toast.error("Select a weaver and a scheme");
    const { error } = await supabase.from("scheme_enrollments").insert({
      weaver_id: form.weaver_id,
      scheme_id: form.scheme_id,
      eligible: form.eligible === "yes",
      applied_date: form.applied_date,
      amount_received: form.amount_received ? Number(form.amount_received) : 0,
      next_renewal_date: form.next_renewal_date || null,
      remarks: form.remarks || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Application recorded");
    setOpen(false);
    setForm({ weaver_id: "", scheme_id: "", eligible: "yes", applied_date: new Date().toISOString().slice(0, 10), amount_received: "", next_renewal_date: "", remarks: "" });
    load();
  }

  async function decide(row: Enrollment, status: "approved" | "rejected") {
    const { error } = await supabase
      .from("scheme_enrollments")
      .update({ status, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() })
      .eq("id", row.id);
    if (error) return toast.error(error.message);
    toast.success(status === "approved" ? "Application approved" : "Application rejected");
    load();
  }

  function exportCsv() {
    const head = ["Weaver Code", "Weaver", "Scheme", "Eligible", "Applied Date", "Status", "Amount Received", "Next Renewal", "Remarks"];
    const body = filtered.map((r) => [
      weaverById[r.weaver_id]?.code ?? "", weaverById[r.weaver_id]?.full_name ?? "",
      schemeById[r.scheme_id]?.name ?? "", r.eligible ? "Yes" : "No", r.applied_date,
      r.status, String(r.amount_received ?? 0), r.next_renewal_date ?? "", (r.remarks ?? "").replace(/[\n,]/g, " "),
    ]);
    const csv = [head, ...body].map((line) => line.map((c) => `"${c}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "scheme-applications.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  // Reports
  const bySchemeReport = useMemo(() => schemes.map((s) => {
    const list = filtered.filter((r) => r.scheme_id === s.id);
    return {
      key: s.id, label: s.name,
      total: list.length,
      approved: list.filter((r) => r.status === "approved").length,
      pending: list.filter((r) => r.status === "pending").length,
      amount: list.reduce((n, r) => n + Number(r.amount_received || 0), 0),
    };
  }), [schemes, filtered]);

  const byWeaverReport = useMemo(() => {
    const map = new Map<string, { key: string; label: string; total: number; approved: number; pending: number; amount: number }>();
    for (const r of filtered) {
      const w = weaverById[r.weaver_id];
      const key = r.weaver_id;
      const cur = map.get(key) ?? { key, label: w ? `${w.full_name} (${w.code})` : "Unknown weaver", total: 0, approved: 0, pending: 0, amount: 0 };
      cur.total += 1;
      if (r.status === "approved") cur.approved += 1;
      if (r.status === "pending") cur.pending += 1;
      cur.amount += Number(r.amount_received || 0);
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.amount - a.amount);
  }, [filtered, weaverById]);

  const byMonthReport = useMemo(() => {
    const map = new Map<string, { key: string; label: string; total: number; approved: number; pending: number; amount: number }>();
    for (const r of filtered) {
      const key = r.applied_date.slice(0, 7);
      const cur = map.get(key) ?? { key, label: key, total: 0, approved: 0, pending: 0, amount: 0 };
      cur.total += 1;
      if (r.status === "approved") cur.approved += 1;
      if (r.status === "pending") cur.pending += 1;
      cur.amount += Number(r.amount_received || 0);
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Government Schemes"
        description="Welfare, insurance, pension and subsidy programmes for registered weavers."
        actions={canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportCsv}><Download className="mr-1 h-4 w-4" />Export</Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]">
                  <Plus className="mr-1 h-4 w-4" />New Application
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader><DialogTitle>Record Scheme Application</DialogTitle></DialogHeader>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Weaver</Label>
                    <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select weaver" /></SelectTrigger>
                      <SelectContent>
                        {weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name} · {w.code}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Scheme</Label>
                    <Select value={form.scheme_id} onValueChange={(v) => setForm({ ...form, scheme_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select scheme" /></SelectTrigger>
                      <SelectContent>
                        {schemes.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Eligibility</Label>
                    <Select value={form.eligible} onValueChange={(v) => setForm({ ...form, eligible: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Eligible</SelectItem>
                        <SelectItem value="no">Not eligible</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Applied date</Label>
                    <Input type="date" value={form.applied_date} onChange={(e) => setForm({ ...form, applied_date: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Amount received (₹)</Label>
                    <Input type="number" min="0" value={form.amount_received} onChange={(e) => setForm({ ...form, amount_received: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Next renewal date</Label>
                    <Input type="date" value={form.next_renewal_date} onChange={(e) => setForm({ ...form, next_renewal_date: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Remarks</Label>
                    <Textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                  </div>
                </div>
                <DialogFooter><Button onClick={submit}>Save application</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        ) : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Users} label="Eligible Weavers" value={String(eligibleWeavers)} hint="Active registered weavers" />
        <Kpi icon={CheckCircle2} label="Approved Applications" value={String(approved)} />
        <Kpi icon={Clock} label="Pending Applications" value={String(pending)} />
        <Kpi icon={IndianRupee} label="Total Benefits Received" value={inr(totalBenefits)} />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Supported Schemes</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {schemes.map((s) => {
            const list = rows.filter((r) => r.scheme_id === s.id);
            return (
              <Card key={s.id}>
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Landmark className="h-5 w-5" /></div>
                    <CardTitle className="text-base leading-tight">{s.name}</CardTitle>
                  </div>
                  <Badge className={s.active ? "bg-emerald-100 text-emerald-800" : "bg-muted text-foreground"}>{s.active ? "Active" : "Inactive"}</Badge>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm text-muted-foreground">{s.description || "No description provided."}</p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span><strong className="text-foreground">{list.length}</strong> applications</span>
                    <span><strong className="text-foreground">{list.filter((r) => r.status === "approved").length}</strong> approved</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search weaver or scheme" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={schemeFilter} onValueChange={setSchemeFilter}>
            <SelectTrigger><SelectValue placeholder="Scheme" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All schemes</SelectItem>
              {schemes.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </CardContent>
      </Card>

      <Tabs defaultValue="applications">
        <TabsList>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="by-scheme">By Scheme</TabsTrigger>
          <TabsTrigger value="by-weaver">By Weaver</TabsTrigger>
          <TabsTrigger value="by-date">By Date</TabsTrigger>
        </TabsList>

        <TabsContent value="applications" className="mt-4">
          {loading ? (
            <EmptyState title="Loading applications…" />
          ) : filtered.length === 0 ? (
            <EmptyState title="No scheme applications" description={canEdit ? "Record the first weaver application." : "No schemes assigned to you yet."} />
          ) : (
            <Card><CardContent className="overflow-x-auto p-0"><Table>
              <TableHeader><TableRow>
                <TableHead>Weaver</TableHead><TableHead>Scheme</TableHead><TableHead>Eligibility</TableHead>
                <TableHead>Applied</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead>
                <TableHead>Next Renewal</TableHead><TableHead>Remarks</TableHead>
                {canEdit && <TableHead className="text-right">Actions</TableHead>}
              </TableRow></TableHeader>
              <TableBody>{filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    {weaverById[r.weaver_id]?.full_name ?? "—"}
                    <div className="font-mono text-[11px] text-muted-foreground">{weaverById[r.weaver_id]?.code}</div>
                  </TableCell>
                  <TableCell>{schemeById[r.scheme_id]?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge className={r.eligible ? "bg-emerald-100 text-emerald-800" : "bg-muted text-foreground"}>{r.eligible ? "Eligible" : "Not eligible"}</Badge>
                  </TableCell>
                  <TableCell>{r.applied_date}</TableCell>
                  <TableCell><Badge className={STATUS_STYLE[r.status]}>{r.status}</Badge></TableCell>
                  <TableCell className="text-right">{inr(Number(r.amount_received || 0))}</TableCell>
                  <TableCell>{r.next_renewal_date ?? "—"}</TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted-foreground">{r.remarks || "—"}</TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      {r.status === "pending" ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" onClick={() => decide(r, "approved")}>Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => decide(r, "rejected")}>Reject</Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Reviewed</span>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}</TableBody>
            </Table></CardContent></Card>
          )}
        </TabsContent>

        {([
          { v: "by-scheme", data: bySchemeReport, head: "Scheme" },
          { v: "by-weaver", data: byWeaverReport, head: "Weaver" },
          { v: "by-date", data: byMonthReport, head: "Month" },
        ] as const).map((tab) => (
          <TabsContent key={tab.v} value={tab.v} className="mt-4">
            {tab.data.length === 0 ? <EmptyState title="No data for the current filters" /> : (
              <Card><CardContent className="overflow-x-auto p-0"><Table>
                <TableHeader><TableRow>
                  <TableHead>{tab.head}</TableHead><TableHead className="text-right">Applications</TableHead>
                  <TableHead className="text-right">Approved</TableHead><TableHead className="text-right">Pending</TableHead>
                  <TableHead className="text-right">Benefits</TableHead>
                </TableRow></TableHeader>
                <TableBody>{tab.data.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell className="font-medium">{row.label}</TableCell>
                    <TableCell className="text-right">{row.total}</TableCell>
                    <TableCell className="text-right">{row.approved}</TableCell>
                    <TableCell className="text-right">{row.pending}</TableCell>
                    <TableCell className="text-right">{inr(row.amount)}</TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table></CardContent></Card>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
