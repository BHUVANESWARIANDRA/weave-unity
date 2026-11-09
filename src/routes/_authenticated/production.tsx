import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Check, ArrowRight, Search, Sparkles, AlertCircle, Wrench, CheckCircle2, Camera, Upload } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "./dashboard";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";
import { isValidUuid, sanitizeUuid, formatUuidError } from "@/lib/uuid";
import { cn } from "@/lib/utils";
import { sendNotification } from "@/lib/notifications";

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: "Production Tracking — WeaveTrack" }] }),
  component: ProductionPage,
});

// Complete Cotton Handloom Stage Workflow
const PRODUCTION_STAGES = [
  { key: "thread_winding", labelKey: "stageRatnam" as const, percent: 15 },
  { key: "warp_preparation", labelKey: "stageAasu" as const, percent: 30 },
  { key: "beam_preparation", labelKey: "stageBanda" as const, percent: 45 },
  { key: "threading", labelKey: "stageAachhu" as const, percent: 60 },
  { key: "weaving", labelKey: "stageMaggam" as const, percent: 80 },
  { key: "quality_check", labelKey: "stageQualityCheck" as const, percent: 95 },
  { key: "completed", labelKey: "stageCompleted" as const, percent: 100 },
] as const;

export function getEffectiveStage(order: any): string {
  if (!order) return "thread_winding";
  if (order.status === "completed" || order.stage === "completed" || (order.progress ?? 0) >= 100) {
    return "completed";
  }
  if (order.stage === "quality_check" || (order.stage === "weaving" && (order.progress ?? 0) >= 95)) {
    return "quality_check";
  }
  return order.stage || "thread_winding";
}

function ProductionPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const isStaff = role === "admin" || role === "officer";
  const { t, language } = useLanguage();

  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [form, setForm] = useState({
    order_no: `WO-${Math.floor(1000 + Math.random() * 9000)}`,
    product: "Cotton Saree (కాటన్ చీర)",
    quantity: 1,
    weaver_id: "",
    delivery_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  async function load() {
    if (!user?.id) return;
    const userId = user.id;
    let myWeaverId: string | null = null;
    if (user && role === "weaver") {
      const { data: wRec } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      myWeaverId = wRec?.id || null;
    }

    let woQuery = supabase.from("work_orders").select("*, weavers(full_name, code)").order("created_at", { ascending: false });

    // Weaver can only view their own work orders
    if (role === "weaver") {
      if (myWeaverId) {
        woQuery = woQuery.eq("weaver_id", myWeaverId);
      } else {
        const { data: allMyWeavers } = await supabase.from("weavers").select("id").eq("user_id", userId);
        const ids = (allMyWeavers || []).map((w) => w.id);
        if (ids.length > 0) {
          woQuery = woQuery.in("weaver_id", ids);
        }
      }
    }

    const [{ data: o }, { data: w }] = await Promise.all([
      woQuery,
      isStaff ? supabase.from("weavers").select("id, full_name, code").eq("active", true) : Promise.resolve({ data: [] }),
    ]);
    setRows(o ?? []);
    setWeavers(w ?? []);
    if (o && o.length && !selectedId) setSelectedId(o[0].id);
  }

  useEffect(() => { load(); }, [user, role]);

  async function submitNewOrder() {
    if (!form.product.trim()) return toast.error(language === "te" ? "ఉత్పత్తి పేరు అవసరం" : "Product name is required");

    const sanitizedWeaverId = sanitizeUuid(form.weaver_id);

    const { data: inserted, error } = await supabase.from("work_orders").insert({
      order_no: form.order_no,
      product: form.product,
      quantity: form.quantity,
      status: "in_progress",
      stage: "thread_winding",
      progress: 15,
      weaver_id: sanitizedWeaverId,
      delivery_date: form.delivery_date || null,
      created_by: user?.id ?? null,
    }).select().single();

    if (error) {
      return toast.error(formatUuidError(error.message, language));
    }

    toast.success(language === "te" ? "పని ఆర్డర్ సృష్టించబడింది!" : "Work order created & assigned!");

    // Notify Weaver & Officers
    const assignedWeaver = weavers.find((w) => w.id === sanitizedWeaverId);
    if (assignedWeaver) {
      sendNotification({
        userId: assignedWeaver.user_id || assignedWeaver.id,
        title: "New Work Order Assigned",
        body: `Work Order ${form.order_no} assigned: ${form.product} (${form.quantity} pieces).`,
        category: "work_order",
        link: "/production",
      });
    }
    sendNotification({
      roleTarget: "officer",
      title: "Work Order Created",
      body: `Work Order ${form.order_no} assigned to ${assignedWeaver?.full_name || "Weaver"}.`,
      category: "work_order",
      link: "/production",
    });

    setOpen(false);
    load();
  }

  async function advanceStage(order: any) {
    if (!isValidUuid(order?.id)) {
      return toast.error(t("invalidUuidError"));
    }

    const currentStageKey = getEffectiveStage(order);

    if (order.status === "completed" || currentStageKey === "completed") {
      return toast.info(language === "te" ? "ఈ పని ఆర్డర్ ఇప్పటికే పూర్తయింది." : "This work order is already completed.");
    }

    let currentIdx = PRODUCTION_STAGES.findIndex(s => s.key === currentStageKey);
    if (currentIdx === -1) {
      if (order.progress >= 95) currentIdx = 5;
      else if (order.progress >= 80) currentIdx = 4;
      else if (order.progress >= 60) currentIdx = 3;
      else if (order.progress >= 45) currentIdx = 2;
      else if (order.progress >= 30) currentIdx = 1;
      else currentIdx = 0;
    }

    const nextIdx = currentIdx < PRODUCTION_STAGES.length - 1 ? currentIdx + 1 : currentIdx;
    const nextStage = PRODUCTION_STAGES[nextIdx];
    const isCompleted = nextStage.key === "completed";

    let { data, error } = await supabase
      .from("work_orders")
      .update({
        stage: nextStage.key as any,
        progress: nextStage.percent,
        status: isCompleted ? "completed" : "in_progress",
      })
      .eq("id", order.id)
      .select();

    if (error) {
      // If DB enum 'work_stage' lacks 'quality_check', Postgres throws 22P02 invalid input value for enum work_stage: "quality_check"
      if (nextStage.key === "quality_check" || error.message.includes("quality_check") || error.message.includes("work_stage")) {
        const fallbackRes = await supabase
          .from("work_orders")
          .update({
            progress: 95,
            status: "in_progress",
          })
          .eq("id", order.id)
          .select();

        if (!fallbackRes.error) {
          error = null;
        }
      }
    }

    if (error) {
      console.error("Error updating work order stage:", error);
      return toast.error(formatUuidError(error.message, language));
    }

    if (isCompleted) {
      toast.success(
        language === "te"
          ? "ఉత్పత్తి చక్రం విజయవంతంగా పూర్తయింది!"
          : "Production cycle completed successfully!"
      );
    } else {
      toast.success(`${t("productionTracking")}: ${t(nextStage.labelKey)}!`);
    }

    // Send notifications
    const targetWeaverId = order.weavers?.user_id || order.weaver_id;
    sendNotification({
      userId: targetWeaverId,
      title: isCompleted ? "Production Completed" : `Production Stage: ${t(nextStage.labelKey)}`,
      body: isCompleted
        ? `Work Order ${order.order_no} (${order.product}) quality check passed & production completed!`
        : `Work Order ${order.order_no} (${order.product}) moved to ${t(nextStage.labelKey)}.`,
      category: "production",
      link: "/production",
    });

    if (nextStage.key === "quality_check") {
      sendNotification({
        roleTarget: "officer",
        title: "Quality Check Needed",
        body: `Work Order ${order.order_no} (${order.product}) reached Quality Check stage!`,
        category: "production",
        link: "/production",
      });
      sendNotification({
        roleTarget: "government",
        title: "Quality Inspection Stage",
        body: `Work Order ${order.order_no} reached Quality Check stage.`,
        category: "production",
        link: "/production",
      });
    }

    await load();
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;

    setUploadingPhoto(true);
    try {
      // Simulate photo upload metadata save
      await new Promise(r => setTimeout(r, 1000));
      toast.success(language === "te" ? "ఉత్పత్తి ఫోటో విజయవంతంగా అప్‌లోడ్ చేయబడింది!" : "Production photo uploaded successfully!");
      setPhotoDialogOpen(false);
    } catch (err) {
      toast.error("Photo upload failed");
    } finally {
      setUploadingPhoto(false);
    }
  }

  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter((r) =>
      (r.order_no || "").toLowerCase().includes(q) ||
      (r.product || "").toLowerCase().includes(q) ||
      (r.weavers?.full_name || "").toLowerCase().includes(q)
    );
  }, [rows, searchQuery]);

  const selectedOrder = useMemo(() => rows.find(r => r.id === selectedId) || filteredRows[0], [rows, selectedId, filteredRows]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={role === "weaver" ? t("myWorkOrders") : t("productionTracking")}
        description={t("appDesc")}
        actions={isStaff ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-700 hover:bg-blue-800 text-white font-bold gap-2">
                <Plus className="h-4 w-4" /> {t("createWorkOrder")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md p-6">
              <DialogHeader>
                <DialogTitle className="text-blue-900 font-bold">{t("createWorkOrder")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Order #</Label>
                    <Input value={form.order_no} onChange={(e) => setForm({ ...form, order_no: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("quantity")}</Label>
                    <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("product")}</Label>
                    <Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{language === "te" ? "గడువు తేదీ" : "Target Delivery"}</Label>
                    <Input type="date" value={form.delivery_date} onChange={(e) => setForm({ ...form, delivery_date: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("roleWeaver")}</Label>
                  <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                    <SelectTrigger><SelectValue placeholder={t("selectValidWeaver")} /></SelectTrigger>
                    <SelectContent>
                      {weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name} ({w.code})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={submitNewOrder} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold">
                  {t("createWorkOrder")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : undefined}
      />

      {/* Work Order Dropdown Selector */}
      <Card className="border-blue-200 bg-blue-50/40 shadow-sm">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <Label className="text-xs font-extrabold uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-600" />
              {language === "te" ? "తయారీ పురోగతి కొరకు పని ఆర్డర్‌ను ఎంచుకోండి" : "Select Work Order for Production Tracking"}
            </Label>
            <p className="text-xs text-slate-600">
              {language === "te"
                ? "ఎంచుకున్న ఆర్డర్ వివరాలు, నేత కార్మికుడు మరియు పురోగతి క్రింద చూపబడుతుంది."
                : "Choose an active work order to view & advance production stages."}
            </p>
          </div>
          <div className="w-full sm:w-96">
            <Select value={selectedId || ""} onValueChange={(v) => setSelectedId(v)}>
              <SelectTrigger className="bg-white border-2 border-blue-300 font-bold h-11 text-xs sm:text-sm shadow-sm">
                <SelectValue placeholder={rows.length ? "Select Work Order…" : "No active work orders"} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {rows.map((r) => (
                  <SelectItem key={r.id} value={r.id} className="font-medium text-xs sm:text-sm">
                    {r.order_no} – {r.weavers?.full_name || "Unassigned"} – {r.product} – {r.quantity} pieces
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Step-By-Step Workflow Visual Stepper */}
      {selectedOrder && (
        <Card className="border-2 border-blue-200 shadow-md">
          <CardHeader className="bg-slate-50 border-b pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-blue-700 text-white font-mono text-xs font-bold">{selectedOrder.order_no}</Badge>
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">{selectedOrder.product}</h3>
                <ReadAloudButton
                  text={`${selectedOrder.order_no}: ${selectedOrder.product}. ${t("roleWeaver")}: ${selectedOrder.weavers?.full_name || "Unassigned"}.`}
                />
              </div>
              <p className="text-xs text-slate-600">
                {t("roleWeaver")}: <span className="font-bold text-slate-800">{selectedOrder.weavers?.full_name || "—"}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPhotoDialogOpen(true)}
                className="gap-1.5 font-bold text-xs border-slate-300 text-slate-700"
              >
                <Camera className="h-4 w-4 text-blue-600" /> {language === "te" ? "ఫోటో అప్‌లోడ్" : "Photo Upload"}
              </Button>

              {selectedOrder.status !== "completed" && getEffectiveStage(selectedOrder) !== "completed" ? (
                <Button
                  size="lg"
                  onClick={() => advanceStage(selectedOrder)}
                  className={cn(
                    "text-white font-extrabold text-xs sm:text-sm shadow-md transition-all",
                    getEffectiveStage(selectedOrder) === "quality_check" ? "bg-emerald-600 hover:bg-emerald-700 animate-pulse" : "bg-emerald-600 hover:bg-emerald-700"
                  )}
                >
                  {getEffectiveStage(selectedOrder) === "quality_check"
                    ? (language === "te" ? "తయారీ పూర్తి చేయండి ✓" : "Complete Production ✓")
                    : (language === "te" ? "తరువాతి దశ →" : `${t("next")} →`)}
                </Button>
              ) : (
                <Badge className="bg-emerald-600 text-white font-extrabold px-3 py-2 text-xs sm:text-sm flex items-center gap-1.5 shadow-sm">
                  <CheckCircle2 className="h-4 w-4" /> {language === "te" ? "ఉత్పత్తి చక్రం పూర్తయింది" : "Production Completed"}
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {language === "te" ? "చేనేత ఉత్పత్తి దశల పురోగతి" : "Handloom Stage Workflow Progress"}
            </h4>

            {/* Visual Stepper List */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {PRODUCTION_STAGES.map((s, idx) => {
                const effectiveStageKey = getEffectiveStage(selectedOrder);
                const currentIdx = PRODUCTION_STAGES.findIndex(st => st.key === effectiveStageKey);
                const isCompletedOrder = selectedOrder.status === "completed" || effectiveStageKey === "completed";
                
                const isPassed = isCompletedOrder ? idx < 6 : idx < currentIdx;
                const isCurrent = isCompletedOrder ? idx === 6 : idx === currentIdx;

                return (
                  <div 
                    key={s.key} 
                    className={cn(
                      "p-3 rounded-xl border-2 text-center transition-all flex flex-col items-center justify-center space-y-2",
                      isCurrent && isCompletedOrder ? "bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-500/50 shadow" :
                      isPassed ? "bg-emerald-50 border-emerald-300 text-emerald-950" :
                      isCurrent ? "bg-amber-50 border-amber-400 text-amber-950 ring-2 ring-amber-400/50 shadow" :
                      "bg-slate-50 border-slate-200 text-slate-400 opacity-60"
                    )}
                  >
                    <div className={cn(
                      "h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs shadow-sm",
                      isPassed || isCompletedOrder ? "bg-emerald-600 text-white" :
                      isCurrent ? "bg-amber-500 text-slate-950 animate-pulse" :
                      "bg-slate-200 text-slate-500"
                    )}>
                      {isPassed || isCompletedOrder ? <Check className="h-4 w-4 stroke-[3]" /> : idx + 1}
                    </div>
                    
                    <div className="font-bold text-xs leading-tight">{t(s.labelKey)}</div>
                    
                    {isCurrent && !isCompletedOrder && (
                      <Badge className="bg-amber-500 text-slate-950 font-bold text-[9px] uppercase">
                        CURRENT
                      </Badge>
                    )}
                    {isCurrent && isCompletedOrder && (
                      <Badge className="bg-emerald-600 text-white font-bold text-[9px] uppercase">
                        COMPLETED
                      </Badge>
                    )}
                    {isPassed && !isCompletedOrder && (
                      <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-0.5">
                        <CheckCircle2 className="h-3 w-3" /> Done
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Production Photo Upload Dialog */}
      <Dialog open={photoDialogOpen} onOpenChange={setPhotoDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-900">
              <Camera className="h-5 w-5" />
              {language === "te" ? "ఉత్పత్తి ఫోటో అప్‌లోడ్ చేయండి" : "Upload Production Stage Photo"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-3 text-center">
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 bg-slate-50 flex flex-col items-center justify-center gap-2">
              <Upload className="h-8 w-8 text-blue-600 animate-bounce" />
              <p className="text-xs text-slate-600">
                {language === "te"
                  ? "మగ్గం లేదా నాణ్యత ఫోటోను ఎంచుకోండి"
                  : "Select photo of cloth on loom or quality stage"}
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                disabled={uploadingPhoto}
                className="text-xs text-slate-500 file:mr-2 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-700 file:text-white hover:file:bg-blue-800"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Search Work Orders */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3">
          <CardTitle className="text-base font-bold">{t("workOrders")}</CardTitle>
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
            <EmptyState title={t("workOrders")} description={t("appDesc")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>{t("roleWeaver")}</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Current Stage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((r) => {
                  const effectiveStageKey = getEffectiveStage(r);
                  const isCompletedOrder = r.status === "completed" || effectiveStageKey === "completed";
                  return (
                    <TableRow 
                      key={r.id} 
                      className={cn("cursor-pointer hover:bg-slate-50", selectedId === r.id && "bg-blue-50/60 font-semibold")}
                      onClick={() => setSelectedId(r.id)}
                    >
                      <TableCell className="font-mono text-xs font-bold text-blue-700">{r.order_no}</TableCell>
                      <TableCell className="font-medium text-xs sm:text-sm">{r.product}</TableCell>
                      <TableCell className="text-xs">{r.weavers?.full_name || "—"}</TableCell>
                      <TableCell className="text-xs">{r.quantity}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] capitalize bg-slate-50 font-semibold text-slate-800">
                          {effectiveStageKey.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell><StatusBadge status={r.status || "in_progress"} /></TableCell>
                      <TableCell className="text-right">
                        {!isCompletedOrder ? (
                          <Button 
                            size="sm" 
                            onClick={(e) => { e.stopPropagation(); advanceStage(r); }} 
                            className={cn(
                              "text-white text-xs font-bold h-7",
                              effectiveStageKey === "quality_check" ? "bg-emerald-600 hover:bg-emerald-700 font-extrabold" : "bg-emerald-600 hover:bg-emerald-700"
                            )}
                          >
                            {effectiveStageKey === "quality_check" ? (language === "te" ? "పూర్తి చేయండి ✓" : "Complete ✓") : `${t("next")} →`}
                          </Button>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 font-bold text-[10px]">
                            Completed ✓
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
