import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, PackageCheck, LayoutGrid, Table as TableIcon, Eye, Image as ImageIcon } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "./dashboard";

export const Route = createFileRoute("/_authenticated/finished-products")({
  head: () => ({ meta: [{ title: "Finished Products — WeaveTrack" }] }),
  component: FinishedProductsPage,
});

const PRODUCT_TYPES = ["Cotton Saree", "Pujari Vastram", "Mancha Cloth", "Other"] as const;
const GRADES = ["A", "B", "C"] as const;

export type ProductImageDetail = {
  image: string;
  alt: string;
  fallback: string;
};

// Distinct Product-Specific Pure Cotton Handloom Image Mapping (No Silk / Pattu)
export function getCottonProductDetails(productType?: string, productName?: string): ProductImageDetail {
  const text = `${productType || ""} ${productName || ""}`.toLowerCase();

  // 1. Pujari Vastram (Traditional White / Off-White Temple Sacred Cloth)
  if (text.includes("vastram") || text.includes("pujari")) {
    return {
      image: "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=600&q=80",
      alt: "Traditional cotton Pujari Vastram",
      fallback: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80",
    };
  }

  // 2. Mancha Cloth (Handwoven Cotton Bed/Sheet Textile Spread)
  if (text.includes("mancha") || text.includes("bed") || text.includes("sheet")) {
    return {
      image: "https://images.unsplash.com/photo-1600121848594-d8644e57abab?auto=format&fit=crop&w=600&q=80",
      alt: "Handwoven cotton Mancha cloth",
      fallback: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80",
    };
  }

  // 3. Cotton Saree (Traditional Cotton Handloom Saree Fold/Texture)
  if (text.includes("saree")) {
    return {
      image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
      alt: "Cotton handloom saree",
      fallback: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80",
    };
  }

  // 4. Default Handwoven Cotton Textile
  return {
    image: "https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=600&q=80",
    alt: "Handwoven cotton textile product",
    fallback: "https://images.unsplash.com/photo-1600121848594-d8644e57abab?auto=format&fit=crop&w=600&q=80",
  };
}

export function getCottonProductImage(productType?: string, productName?: string): string {
  return getCottonProductDetails(productType, productName).image;
}

function FinishedProductsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const isStaff = role === "admin" || role === "officer";

  const [rows, setRows] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  const [q, setQ] = useState("");
  const [fType, setFType] = useState<string>("all");
  const [fGrade, setFGrade] = useState<string>("all");
  const [fDate, setFDate] = useState<string>("");

  const [form, setForm] = useState({
    work_order_id: "",
    weaver_id: "",
    weaver_name: "",
    product_type: "Cotton Saree",
    product: "",
    quantity: 1,
    quality_grade: "A",
    finished_on: new Date().toISOString().slice(0, 10),
    remarks: "",
  });

  async function load() {
    if (!user?.id) return;
    const userId = user.id;
    let myWeaverId: string | null = null;
    if (user && role === "weaver") {
      const { data: wRec } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      myWeaverId = wRec?.id || null;
    }

    let fpQuery = supabase.from("finished_products")
      .select("*, weavers(full_name), work_orders(order_no)")
      .order("finished_on", { ascending: false });

    let wosQuery = supabase.from("work_orders")
      .select("id, order_no, product, quantity, weaver_id, status, weavers(full_name)")
      .eq("status", "completed")
      .order("updated_at", { ascending: false });

    if (role === "weaver") {
      if (myWeaverId) {
        fpQuery = fpQuery.eq("weaver_id", myWeaverId);
        wosQuery = wosQuery.eq("weaver_id", myWeaverId);
      } else {
        const { data: allMyWeavers } = await supabase.from("weavers").select("id").eq("user_id", userId);
        const ids = (allMyWeavers || []).map((w) => w.id);
        if (ids.length > 0) {
          fpQuery = fpQuery.in("weaver_id", ids);
          wosQuery = wosQuery.in("weaver_id", ids);
        }
      }
    }

    const [{ data: fp }, { data: wos }] = await Promise.all([
      fpQuery,
      wosQuery,
    ]);
    setRows(fp ?? []);
    // Pending collection = completed work orders with no finished_products record yet
    const collected = new Set((fp ?? []).map((r: any) => r.work_order_id).filter(Boolean));
    setPending((wos ?? []).filter((w: any) => !collected.has(w.id)));
  }
  useEffect(() => { load(); }, [user, role]);

  function pickWorkOrder(id: string) {
    const wo = pending.find((w) => w.id === id);
    if (!wo) return;
    setForm((f) => ({
      ...f,
      work_order_id: id,
      weaver_id: wo.weaver_id || "",
      weaver_name: wo.weavers?.full_name || "—",
      product: wo.product || f.product,
      quantity: wo.quantity || f.quantity,
    }));
  }

  async function submit() {
    if (!form.work_order_id) return toast.error("Select a work order");
    if (!form.product.trim()) return toast.error("Product name is required");
    if (!form.quantity || form.quantity <= 0) return toast.error("Quantity must be > 0");
    const { error } = await supabase.from("finished_products").insert({
      work_order_id: form.work_order_id,
      weaver_id: form.weaver_id || null,
      product_type: form.product_type,
      product: form.product,
      quantity: form.quantity,
      quality_grade: form.quality_grade,
      finished_on: form.finished_on,
      remarks: form.remarks || null,
      received_by: user?.id ?? null,
      created_by: user?.id ?? null,
      status: "in_stock",
    });
    if (error) return toast.error(error.message);
    toast.success("Product received & added to inventory");
    setOpen(false);
    setForm((f) => ({ ...f, work_order_id: "", weaver_id: "", weaver_name: "", product: "", quantity: 1, remarks: "" }));
    load();
  }

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const receivedToday = rows.filter((r) => r.finished_on === today).length;
    const byType = (t: string) => rows.filter((r) => (r.product_type || r.product || "").toLowerCase().includes(t.toLowerCase()))
      .reduce((s, r) => s + Number(r.quantity || 0), 0);
    return {
      receivedToday,
      sarees: byType("saree"),
      vastram: byType("vastram"),
      mancha: byType("mancha"),
      pending: pending.length,
    };
  }, [rows, pending]);

  const filtered = useMemo(() => rows.filter((r) => {
    if (fType !== "all" && r.product_type !== fType) return false;
    if (fGrade !== "all" && r.quality_grade !== fGrade) return false;
    if (fDate && r.finished_on !== fDate) return false;
    if (q) {
      const s = q.toLowerCase();
      if (!(`${r.product} ${r.weavers?.full_name ?? ""} ${r.work_orders?.order_no ?? ""}`.toLowerCase().includes(s))) return false;
    }
    return true;
  }), [rows, q, fType, fGrade, fDate]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finished Products"
        description="Collect completed pure cotton handloom products from weavers and manage cooperative inventory."
        actions={isStaff && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm">
                <Plus className="mr-1.5 h-4 w-4" />Receive Product
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle className="text-lg font-extrabold text-slate-900">Receive Finished Product</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="font-semibold text-xs">Work Order *</Label>
                  <Select value={form.work_order_id} onValueChange={pickWorkOrder}>
                    <SelectTrigger><SelectValue placeholder={pending.length ? "Select completed work order" : "No pending collections"} /></SelectTrigger>
                    <SelectContent>
                      {pending.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.order_no} — {w.product} ({w.weavers?.full_name || "—"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="font-semibold text-xs">Weaver</Label><Input value={form.weaver_name} readOnly className="bg-muted text-xs font-bold" /></div>
                <div className="space-y-1.5">
                  <Label className="font-semibold text-xs">Product Type *</Label>
                  <Select value={form.product_type} onValueChange={(v) => setForm({ ...form, product_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PRODUCT_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2"><Label className="font-semibold text-xs">Product Name *</Label>
                  <Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} placeholder="e.g. Mangalagiri Cotton Saree — Maroon border" />
                </div>
                <div className="space-y-1.5"><Label className="font-semibold text-xs">Pieces / Quantity *</Label>
                  <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="font-semibold text-xs">Quality Grade</Label>
                  <Select value={form.quality_grade} onValueChange={(v) => setForm({ ...form, quality_grade: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{GRADES.map((g) => <SelectItem key={g} value={g}>Grade {g}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="font-semibold text-xs">Received Date</Label>
                  <Input type="date" value={form.finished_on} onChange={(e) => setForm({ ...form, finished_on: e.target.value })} />
                </div>
                <div className="space-y-1.5"><Label className="font-semibold text-xs">Received By</Label>
                  <Input value={user?.email ?? ""} readOnly className="bg-muted text-xs" />
                </div>
                <div className="space-y-1.5 sm:col-span-2"><Label className="font-semibold text-xs">Remarks</Label>
                  <Textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional quality or weave notes" />
                </div>
              </div>
              <DialogFooter><Button onClick={submit} className="bg-blue-700 hover:bg-blue-800 text-white font-bold">Receive & Add to Inventory</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <StatCard label="Received Today" value={stats.receivedToday} sub="New collections" />
        <StatCard label="Cotton Sarees" value={stats.sarees} sub="Mangalagiri / Chirala" tone="blue" />
        <StatCard label="Pujari Vastram" value={stats.vastram} sub="Sacred temple cloth" tone="amber" />
        <StatCard label="Mancha Cloth" value={stats.mancha} sub="Handwoven bed sheets" tone="emerald" />
        <StatCard label="Pending Collection" value={stats.pending} sub="Awaiting society pickup" tone="orange" />
      </div>

      {/* Pending Collection List */}
      {isStaff && pending.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/30">
          <CardHeader className="py-4"><CardTitle className="text-base font-bold text-amber-950 flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-amber-600" /> Awaiting Collection (Completed Work Orders)
          </CardTitle></CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Order #</TableHead><TableHead>Weaver</TableHead><TableHead>Product</TableHead><TableHead>Qty</TableHead><TableHead className="text-right">Action</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {pending.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-mono text-xs font-bold text-blue-700">{w.order_no}</TableCell>
                    <TableCell className="font-medium text-xs">{w.weavers?.full_name || "—"}</TableCell>
                    <TableCell className="text-xs">{w.product}</TableCell>
                    <TableCell className="text-xs font-bold">{w.quantity} pcs</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs" onClick={() => { pickWorkOrder(w.id); setOpen(true); }}>
                        <PackageCheck className="mr-1 h-3.5 w-3.5" />Receive
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Inventory Section */}
      <Card className="border-slate-200">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">Finished Cotton Inventory</CardTitle>
            <p className="text-xs text-slate-500">Visual cotton handloom product catalog & records</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg border bg-slate-100 p-1">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md text-xs font-bold transition-colors ${viewMode === "grid" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                title="Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-md text-xs font-bold transition-colors ${viewMode === "table" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                title="Table View"
              >
                <TableIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product / weaver" className="h-9 w-48 pl-8 text-xs" />
            </div>

            <Select value={fType} onValueChange={setFType}>
              <SelectTrigger className="h-9 w-36 text-xs"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {PRODUCT_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={fGrade} onValueChange={setFGrade}>
              <SelectTrigger className="h-9 w-32 text-xs"><SelectValue placeholder="Grade" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grades</SelectItem>
                {GRADES.map((g) => <SelectItem key={g} value={g}>Grade {g}</SelectItem>)}
              </SelectContent>
            </Select>

            <Input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className="h-9 w-36 text-xs" />
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          {filtered.length === 0 ? (
            <EmptyState title="No finished products match your filters" description="Received pure cotton handloom products will appear here." />
          ) : viewMode === "grid" ? (
            /* Grid Card View with Product-Specific Cotton Handloom Images */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((r) => {
                const details = getCottonProductDetails(r.product_type, r.product);
                return (
                  <Card key={r.id} className="overflow-hidden border border-slate-200 hover:border-blue-400 transition-all hover:shadow-md group">
                    <div className="relative h-44 bg-slate-100 overflow-hidden">
                      <img
                        src={details.image}
                        alt={details.alt}
                        onError={(e) => {
                          e.currentTarget.src = details.fallback;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <Badge className="absolute top-2.5 left-2.5 bg-slate-950/80 backdrop-blur text-white text-[10px] font-bold border-0">
                        100% COTTON
                      </Badge>
                      {r.quality_grade && (
                        <Badge className="absolute top-2.5 right-2.5 bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                          Grade {r.quality_grade}
                        </Badge>
                      )}
                    </div>

                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-sm leading-tight">{r.product}</h3>
                          <p className="text-xs text-blue-700 font-semibold">{r.product_type || "Cotton Handloom"}</p>
                        </div>
                        <StatusBadge status={r.status || "in_stock"} />
                      </div>

                      <div className="pt-2 border-t text-xs space-y-1 text-slate-600">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Weaver:</span>
                          <span className="font-semibold text-slate-900">{r.weavers?.full_name || "—"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Work Order #:</span>
                          <span className="font-mono text-blue-700 font-bold">{r.work_orders?.order_no || "—"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Quantity / Pieces:</span>
                          <span className="font-bold text-slate-900">{r.quantity} pcs</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Received Date:</span>
                          <span className="font-medium text-slate-700">{r.finished_on}</span>
                        </div>
                        {r.remarks && (
                          <p className="text-[11px] text-slate-500 italic pt-1 truncate">"{r.remarks}"</p>
                        )}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedProduct(r)}
                        className="w-full mt-2 text-xs font-bold border-slate-200 text-blue-900 hover:bg-blue-50"
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" /> View Product Details
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* Table View with Product-Specific Thumbnails */
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Preview</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Weaver</TableHead>
                    <TableHead>Work Order</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => {
                    const details = getCottonProductDetails(r.product_type, r.product);
                    return (
                      <TableRow key={r.id}>
                        <TableCell>
                          <img
                            src={details.image}
                            alt={details.alt}
                            onError={(e) => {
                              e.currentTarget.src = details.fallback;
                            }}
                            className="h-10 w-12 object-cover rounded border"
                          />
                        </TableCell>
                        <TableCell className="text-xs">{r.finished_on}</TableCell>
                        <TableCell className="font-bold text-xs text-slate-900">{r.product}</TableCell>
                        <TableCell className="text-xs">{r.product_type || "Cotton"}</TableCell>
                        <TableCell className="text-xs font-medium">{r.weavers?.full_name || "—"}</TableCell>
                        <TableCell className="font-mono text-xs text-blue-700 font-bold">{r.work_orders?.order_no || "—"}</TableCell>
                        <TableCell className="text-xs font-bold">{r.quantity} pcs</TableCell>
                        <TableCell className="text-xs">{r.quality_grade ? <Badge variant="outline">Grade {r.quality_grade}</Badge> : "—"}</TableCell>
                        <TableCell><StatusBadge status={r.status || "in_stock"} /></TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedProduct(r)} className="h-8 px-2 text-xs font-bold text-blue-700">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Product Modal */}
      {selectedProduct && (
        <Dialog open={!!selectedProduct} onOpenChange={() => setSelectedProduct(null)}>
          <DialogContent className="max-w-md p-6 bg-white rounded-2xl shadow-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-extrabold text-slate-900">{selectedProduct.product}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="relative rounded-xl overflow-hidden border border-slate-200">
                <img
                  src={getCottonProductDetails(selectedProduct.product_type, selectedProduct.product).image}
                  alt={getCottonProductDetails(selectedProduct.product_type, selectedProduct.product).alt}
                  onError={(e) => {
                    e.currentTarget.src = getCottonProductDetails(selectedProduct.product_type, selectedProduct.product).fallback;
                  }}
                  className="w-full h-56 object-cover"
                />
                <Badge className="absolute top-3 left-3 bg-blue-900 text-white font-bold text-xs">
                  100% PURE COTTON HANDLOOM
                </Badge>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-medium">Product Type:</span>
                  <span className="font-bold text-slate-900">{selectedProduct.product_type || "Cotton Saree"}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-medium">Weaver:</span>
                  <span className="font-bold text-slate-900">{selectedProduct.weavers?.full_name || "—"}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-medium">Work Order #:</span>
                  <span className="font-mono text-blue-700 font-bold">{selectedProduct.work_orders?.order_no || "—"}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-medium">Pieces / Quantity:</span>
                  <span className="font-bold text-slate-900">{selectedProduct.quantity} pcs</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-medium">Quality Grade:</span>
                  <span className="font-bold text-amber-800">Grade {selectedProduct.quality_grade || "A"}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500 font-medium">Received Date:</span>
                  <span className="font-medium text-slate-900">{selectedProduct.finished_on}</span>
                </div>
                {selectedProduct.remarks && (
                  <div>
                    <span className="text-slate-500 font-medium block">Remarks:</span>
                    <span className="text-slate-800 italic block mt-0.5">{selectedProduct.remarks}</span>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, tone = "blue" }: { label: string; value: number; sub?: string; tone?: "blue" | "amber" | "emerald" | "orange" }) {
  const borderMap = {
    blue: "border-blue-200",
    amber: "border-amber-200",
    emerald: "border-emerald-200",
    orange: "border-orange-200",
  };
  return (
    <Card className={`border-2 ${borderMap[tone] || "border-slate-200"} shadow-sm`}>
      <CardContent className="p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</div>
        <div className="mt-1 text-2xl font-extrabold text-slate-900">{value}</div>
        {sub && <p className="text-[10px] text-slate-500 font-medium mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}
