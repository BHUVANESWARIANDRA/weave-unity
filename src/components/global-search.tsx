import React, { useState, useEffect } from "react";
import { Search, Loader2, Users, Boxes, Activity, Wallet, Landmark, ArrowRight, X } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/context/language-context";

export const GlobalSearchDialog: React.FC<{ open: boolean; onOpenChange: (open: boolean) => void }> = ({
  open,
  onOpenChange,
}) => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    weavers: any[];
    orders: any[];
    lots: any[];
    payments: any[];
    schemes: any[];
  }>({
    weavers: [],
    orders: [],
    lots: [],
    payments: [],
    schemes: [],
  });

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults({ weavers: [], orders: [], lots: [], payments: [], schemes: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      const q = `%${query.trim()}%`;
      const [
        { data: w },
        { data: o },
        { data: l },
        { data: p },
        { data: s }
      ] = await Promise.all([
        supabase.from("weavers").select("id, code, full_name, phone").or(`full_name.ilike.${q},code.ilike.${q},phone.ilike.${q}`).limit(4),
        supabase.from("work_orders").select("id, order_no, product, status").or(`order_no.ilike.${q},product.ilike.${q}`).limit(4),
        supabase.from("yarn_receipts").select("id, lot_number, yarn_type, supplier").or(`lot_number.ilike.${q},yarn_type.ilike.${q},supplier.ilike.${q}`).limit(4),
        supabase.from("payments").select("id, amount, notes, paid_on").or(`notes.ilike.${q}`).limit(4),
        supabase.from("govt_schemes").select("id, name, category").or(`name.ilike.${q}`).limit(4),
      ]);

      setResults({
        weavers: w ?? [],
        orders: o ?? [],
        lots: l ?? [],
        payments: p ?? [],
        schemes: s ?? [],
      });
      setLoading(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const hasResults =
    results.weavers.length > 0 ||
    results.orders.length > 0 ||
    results.lots.length > 0 ||
    results.payments.length > 0 ||
    results.schemes.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl bg-white shadow-2xl border-2 border-blue-100">
        <div className="p-4 border-b bg-slate-50 flex items-center gap-3">
          <Search className="h-5 w-5 text-blue-700 shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="border-0 bg-transparent text-base focus-visible:ring-0 focus-visible:ring-offset-0 p-0 h-9"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-blue-700 shrink-0" />}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {!query.trim() && (
            <p className="text-xs text-slate-400 text-center py-8">
              {language === "te"
                ? "నేత కార్మికుడి పేరు, ఆర్డర్ సంఖ్య, నూలు లాట్ సంఖ్య లేదా పథకం శోధించండి."
                : "Type to search Weavers, Work Orders, Yarn Lots, Payments, or Government Schemes."}
            </p>
          )}

          {query.trim() && !loading && !hasResults && (
            <p className="text-xs text-slate-500 text-center py-8">
              {language === "te" ? "ఫలితాలు ఏవీ దొరకలేదు." : "No matching records found."}
            </p>
          )}

          {results.weavers.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-blue-700" /> {t("roleWeaver")}
              </div>
              <div className="grid gap-1.5">
                {results.weavers.map((w) => (
                  <div
                    key={w.id}
                    onClick={() => {
                      onOpenChange(false);
                      navigate({ to: "/weavers" });
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer flex items-center justify-between transition-all"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900">{w.full_name}</div>
                      <div className="text-[10px] font-mono text-blue-700">{w.code}</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.orders.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-amber-600" /> {t("workOrders")}
              </div>
              <div className="grid gap-1.5">
                {results.orders.map((o) => (
                  <div
                    key={o.id}
                    onClick={() => {
                      onOpenChange(false);
                      navigate({ to: "/production" });
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer flex items-center justify-between transition-all"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900">{o.product}</div>
                      <div className="text-[10px] font-mono text-blue-700">{o.order_no}</div>
                    </div>
                    <Badge variant="outline" className="text-[10px] capitalize">{o.status}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.lots.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Boxes className="h-3.5 w-3.5 text-emerald-600" /> {t("rawMaterials")}
              </div>
              <div className="grid gap-1.5">
                {results.lots.map((l) => (
                  <div
                    key={l.id}
                    onClick={() => {
                      onOpenChange(false);
                      navigate({ to: "/raw-materials" });
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer flex items-center justify-between transition-all"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900">{l.yarn_type} ({l.supplier})</div>
                      <div className="text-[10px] font-mono text-blue-700">{l.lot_number || "No Lot"}</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
