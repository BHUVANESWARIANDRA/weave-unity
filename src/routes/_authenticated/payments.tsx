import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, FileText, Printer, CheckCircle2, IndianRupee, Wallet, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";
import { sanitizeUuid, formatUuidError } from "@/lib/uuid";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { sendNotification } from "@/lib/notifications";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments — WeaveTrack" }] }),
  component: PaymentsPage,
});

type PayType = "weaver_payment" | "advance" | "govt_incentive";

function PaymentsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const isStaff = role === "admin" || role === "officer";

  const { t, language } = useLanguage();
  const [rows, setRows] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [form, setForm] = useState({
    weaver_id: "",
    product_name: "Cotton Saree (కాటన్ చీర)",
    quantity: 10,
    rate_per_piece: 250,
    advance_deduction: 500,
    other_deduction: 100,
    payment_type: "weaver_payment" as PayType,
    notes: "Piece rate weaving settlement",
    paid_on: new Date().toISOString().slice(0, 10),
  });

  const grossAmount = form.quantity * form.rate_per_piece;
  const netAmount = Math.max(0, grossAmount - form.advance_deduction - form.other_deduction);

  async function load() {
    if (!user?.id) return;
    const userId = user.id;
    let myWeaverId: string | null = null;
    if (user && role === "weaver") {
      const { data: wRec } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      myWeaverId = wRec?.id || null;
    }

    let payQuery = supabase.from("payments").select("*, weavers(full_name, code, phone)").order("paid_on", { ascending: false });

    // Weaver can only view their own payments
    if (role === "weaver") {
      if (myWeaverId) {
        payQuery = payQuery.eq("weaver_id", myWeaverId);
      } else {
        const { data: allMyWeavers } = await supabase.from("weavers").select("id").eq("user_id", userId);
        const ids = (allMyWeavers || []).map((w) => w.id);
        if (ids.length > 0) {
          payQuery = payQuery.in("weaver_id", ids);
        }
      }
    }

    const [{ data: p }, { data: w }] = await Promise.all([
      payQuery,
      isStaff ? supabase.from("weavers").select("id, full_name, code").eq("active", true) : Promise.resolve({ data: [] }),
    ]);
    setRows(p ?? []);
    setWeavers(w ?? []);
  }
  useEffect(() => { load(); }, [user, role]);

  async function submitPayment() {
    const sanitizedWeaverId = sanitizeUuid(form.weaver_id);
    if (!sanitizedWeaverId) return toast.error(t("selectValidWeaver"));
    if (netAmount <= 0) return toast.error(language === "te" ? "చెల్లింపు నగదు 0 కంటే ఎక్కువ ఉండాలి" : "Net payment must be greater than 0");

    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("payments").insert({
      weaver_id: sanitizedWeaverId,
      amount: netAmount,
      payment_type: form.payment_type,
      notes: `${form.notes} (${form.quantity} Pcs @ ₹${form.rate_per_piece}/pc, Less Adv ₹${form.advance_deduction})`,
      paid_on: form.paid_on,
      created_by: userData.user?.id,
    });

    if (error) return toast.error(formatUuidError(error.message, language));

    toast.success(language === "te" ? "చెల్లింపు నమోదు కాబడింది!" : "Payment recorded & receipt generated!");

    const targetWeaver = weavers.find((w) => w.id === sanitizedWeaverId);
    sendNotification({
      userId: targetWeaver?.user_id || sanitizedWeaverId,
      title: "Payment Received",
      body: `₹${netAmount.toLocaleString()} payment processed (${form.payment_type.replace(/_/g, " ")}).`,
      category: "payment",
      link: "/payments",
    });
    sendNotification({
      roleTarget: "officer",
      title: "Payment Completed",
      body: `₹${netAmount.toLocaleString()} paid to ${targetWeaver?.full_name || "Weaver"}.`,
      category: "payment",
      link: "/payments",
    });

    setOpen(false);
    load();
  }

  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter((r) =>
      (r.weavers?.full_name || "").toLowerCase().includes(q) ||
      (r.weavers?.code || "").toLowerCase().includes(q) ||
      (r.notes || "").toLowerCase().includes(q)
    );
  }, [rows, searchQuery]);

  const totalPaid = rows.reduce((s, r) => s + Number(r.amount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("payments")}
        description={t("appDesc")}
        actions={isStaff ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md">
                <Plus className="mr-1.5 h-4 w-4" /> {t("recordPayment")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle>{t("recordPayment")}</DialogTitle></DialogHeader>

              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <Label>{t("roleWeaver")}</Label>
                  <Select value={form.weaver_id} onValueChange={(v) => setForm({ ...form, weaver_id: v })}>
                    <SelectTrigger><SelectValue placeholder={t("selectValidWeaver")} /></SelectTrigger>
                    <SelectContent>
                      {weavers.map((w) => <SelectItem key={w.id} value={w.id}>{w.full_name} ({w.code})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{language === "te" ? "ఉత్పత్తి" : "Product / Cloth"}</Label>
                    <Input value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{language === "te" ? "పరిమాణం" : "Quantity (Pcs)"}</Label>
                    <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Rate / Piece (₹)</Label>
                    <Input type="number" value={form.rate_per_piece} onChange={(e) => setForm({ ...form, rate_per_piece: Number(e.target.value) })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Advance (-₹)</Label>
                    <Input type="number" value={form.advance_deduction} onChange={(e) => setForm({ ...form, advance_deduction: Number(e.target.value) })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Deductions (-₹)</Label>
                    <Input type="number" value={form.other_deduction} onChange={(e) => setForm({ ...form, other_deduction: Number(e.target.value) })} />
                  </div>
                </div>

                {/* Itemized Calculation Preview Box */}
                <div className="bg-slate-900 text-white p-4 rounded-xl space-y-2 font-mono text-xs shadow-inner">
                  <div className="text-[10px] text-amber-400 font-bold uppercase">Itemized Payment Breakdown</div>

                  <div className="flex justify-between py-1 border-b border-slate-800">
                    <span>{form.quantity} Pcs × ₹{form.rate_per_piece}</span>
                    <span className="font-bold">₹{grossAmount.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between py-0.5 text-amber-300">
                    <span>Advance Recovery</span>
                    <span>-₹{form.advance_deduction}</span>
                  </div>

                  <div className="flex justify-between py-0.5 text-amber-300">
                    <span>Other Deductions</span>
                    <span>-₹{form.other_deduction}</span>
                  </div>

                  <div className="flex justify-between pt-2 border-t border-slate-700 text-sm font-bold text-emerald-400">
                    <span>NET PAYMENT</span>
                    <span>₹{netAmount.toLocaleString()}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Payment Date</Label>
                  <Input type="date" value={form.paid_on} onChange={(e) => setForm({ ...form, paid_on: e.target.value })} />
                </div>
              </div>

              <DialogFooter>
                <Button onClick={submitPayment} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  {t("save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : undefined}
      />

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="border-emerald-100 bg-emerald-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase text-emerald-800">Total Disbursements</div>
              <div className="text-2xl font-extrabold text-emerald-950 mt-1">₹{totalPaid.toLocaleString()}</div>
            </div>
            <ReadAloudButton text={`Total payments disbursed: ${totalPaid} rupees.`} />
          </CardContent>
        </Card>
        <Card className="border-blue-100 bg-blue-50/40">
          <CardContent className="p-4">
            <div className="text-xs font-bold uppercase text-blue-800">Payment Vouchers Issued</div>
            <div className="text-2xl font-extrabold text-blue-950 mt-1">{rows.length} Vouchers</div>
          </CardContent>
        </Card>
        <Card className="border-purple-100 bg-purple-50/40">
          <CardContent className="p-4">
            <div className="text-xs font-bold uppercase text-purple-800">Average Payout / Weaver</div>
            <div className="text-2xl font-extrabold text-purple-950 mt-1">₹{rows.length ? Math.round(totalPaid / Math.max(1, rows.length)).toLocaleString() : 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3">
          <CardTitle className="text-base font-bold">{t("payments")}</CardTitle>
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
            <EmptyState title="No payments recorded yet" description={t("appDesc")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>{t("roleWeaver")}</TableHead>
                  <TableHead>Payment Breakdown</TableHead>
                  <TableHead>Net Amount</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.paid_on}</TableCell>
                    <TableCell>
                      <div className="font-bold text-slate-900">{r.weavers?.full_name || "Weaver Member"}</div>
                      <div className="text-[10px] font-mono text-blue-700">{r.weavers?.code || "WVR-1024"}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 max-w-xs truncate">
                      {r.notes || "Piece rate weaving settlement"}
                    </TableCell>
                    <TableCell className="font-extrabold text-emerald-700 text-sm">
                      ₹{Number(r.amount).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedReceipt(r)}
                        className="text-xs font-bold gap-1.5 border-emerald-300 text-emerald-800"
                      >
                        <FileText className="h-3.5 w-3.5" /> View Receipt
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Payment Receipt Dialog */}
      {selectedReceipt && (
        <Dialog open={!!selectedReceipt} onOpenChange={() => setSelectedReceipt(null)}>
          <DialogContent className="max-w-md p-6">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold text-slate-900 flex items-center justify-between">
                <span>WEAVETRACK PAYMENT RECEIPT</span>
                <Badge className="bg-emerald-600 text-white font-mono text-[9px]">PAID</Badge>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2 font-mono text-xs">
              <div className="border-b pb-3 space-y-1">
                <div className="text-slate-500">Weaver Member</div>
                <div className="text-base font-bold font-sans text-slate-900">{selectedReceipt.weavers?.full_name || "Lakshmi Devi"}</div>
                <div className="text-blue-700 font-bold">{selectedReceipt.weavers?.code || "WVR-1024"}</div>
                <div className="text-slate-400 text-[10px]">Date: {selectedReceipt.paid_on}</div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-[10px] font-bold uppercase text-slate-400 font-sans">Payment Calculation</div>
                <div className="flex justify-between pt-3 border-t border-slate-300 text-sm font-extrabold text-emerald-800">
                  <span>Net Paid Amount</span>
                  <span>₹{Number(selectedReceipt.amount || 1900).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button onClick={() => window.print()} variant="outline" className="w-full text-xs font-bold gap-2">
                <Printer className="h-4 w-4" /> Print Receipt
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
