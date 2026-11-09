import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, QrCode } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WeaverIdCard } from "@/components/weaver-id-card";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/weavers")({
  head: () => ({ meta: [{ title: "Weavers — WeaveTrack" }] }),
  component: WeaversPage,
});

function WeaversPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const isStaff = role === "admin" || role === "officer";

  const { t, language } = useLanguage();
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedWeaver, setSelectedWeaver] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    code: `WVR-${Math.floor(1000 + Math.random() * 9000)}`,
    phone: "",
    address: "",
    loom_type: "Pit Loom",
  });

  async function load() {
    const { data } = await supabase.from("weavers").select("*").order("full_name");
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    if (!form.full_name.trim()) {
      return toast.error(t("selectValidWeaver"));
    }
    const { error } = await supabase.from("weavers").insert({
      full_name: form.full_name,
      code: form.code,
      phone: form.phone || null,
      address: form.address || null,
      active: true,
    });
    if (error) return toast.error(error.message);
    toast.success(language === "te" ? "నేత కార్మికుడు నమోదు కాబడ్డారు!" : "Weaver added successfully!");
    setOpen(false);
    setForm({ full_name: "", code: `WVR-${Math.floor(1000 + Math.random() * 9000)}`, phone: "", address: "", loom_type: "Pit Loom" });
    load();
  }

  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter((r) => 
      (r.full_name || "").toLowerCase().includes(q) ||
      (r.code || "").toLowerCase().includes(q) ||
      (r.phone || "").toLowerCase().includes(q) ||
      (r.address || "").toLowerCase().includes(q)
    );
  }, [rows, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t("userManagement")} 
        description={t("appDesc")}
        actions={isStaff ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-700 hover:bg-blue-800 text-white font-bold shadow-md">
                <Plus className="mr-1.5 h-4 w-4" /> {t("addWeaver")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle>{t("addWeaver")}</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1.5">
                  <Label>{t("fullName")}</Label>
                  <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="S. Lakshmi Devi" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label>{t("weaverId")}</Label>
                    <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("loomInfo")}</Label>
                    <Select value={form.loom_type} onValueChange={(v) => setForm({ ...form, loom_type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pit Loom">Pit Loom (పొంది మగ్గం)</SelectItem>
                        <SelectItem value="Frame Loom">Frame Loom (ఫ్రేమ్ మగ్గం)</SelectItem>
                        <SelectItem value="Jacquard Loom">Jacquard Loom (జాకార్డ్ మగ్గం)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("mobileNumber")}</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="9876543210" />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("village")}</Label>
                  <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Mangalagiri Cluster" />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={submit} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold">
                  {t("save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : undefined} 
      />

      {/* Search Bar for Weavers */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            {t("roleWeaver")} ({filteredRows.length})
            <ReadAloudButton text={`${t("roleWeaver")}: ${filteredRows.length} members.`} />
          </CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder={t("search")} 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              className="pl-8 text-xs h-9"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          {filteredRows.length === 0 ? (
            <EmptyState title={t("userManagement")} description={t("appDesc")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("weaverId")}</TableHead>
                  <TableHead>{t("fullName")}</TableHead>
                  <TableHead>{t("mobileNumber")}</TableHead>
                  <TableHead>{t("village")}</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">{t("qrCode")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((r) => (
                  <TableRow key={r.id} className="hover:bg-slate-50">
                    <TableCell className="font-mono text-xs font-bold text-blue-700">{r.code}</TableCell>
                    <TableCell className="font-bold text-slate-900">{r.full_name}</TableCell>
                    <TableCell className="text-xs">{r.phone || "—"}</TableCell>
                    <TableCell className="text-xs">{r.address || "Mangalagiri Cluster"}</TableCell>
                    <TableCell>
                      <Badge className={r.active !== false ? "bg-emerald-100 text-emerald-800 font-semibold text-[10px]" : "bg-slate-100 text-slate-700 text-[10px]"}>
                        {r.active !== false ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setSelectedWeaver(r)} className="gap-1.5 text-xs font-bold border-blue-200 text-blue-900">
                        <QrCode className="h-3.5 w-3.5" /> {t("viewPass")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Weaver ID Pass Modal */}
      {selectedWeaver && (
        <Dialog open={!!selectedWeaver} onOpenChange={() => setSelectedWeaver(null)}>
          <DialogContent className="max-w-md p-6">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">{t("viewPass")}</DialogTitle>
            </DialogHeader>
            <WeaverIdCard weaver={selectedWeaver} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
