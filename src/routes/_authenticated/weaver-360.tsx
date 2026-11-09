import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { User, Boxes, Activity, Wallet, Landmark, Phone, MapPin, Building2, QrCode } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WeaverIdCard } from "@/components/weaver-id-card";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";

export const Route = createFileRoute("/_authenticated/weaver-360")({
  head: () => ({ meta: [{ title: "Weaver 360° Profile — WeaveTrack" }] }),
  component: Weaver360Page,
});

function Weaver360Page() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const { t, language } = useLanguage();

  const [weaver, setWeaver] = useState<any | null>(null);
  const [yarnList, setYarnList] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      let weaverQuery = supabase.from("weavers").select("*");
      if (role === "weaver") {
        weaverQuery = weaverQuery.eq("user_id", user.id);
      }
      const { data: w } = await weaverQuery.limit(1).maybeSingle();
      if (!w) return;
      setWeaver(w);

      const [y, o, p, pay, sch] = await Promise.all([
        supabase.from("yarn_distributions").select("*").eq("weaver_id", w.id),
        supabase.from("work_orders").select("*").eq("weaver_id", w.id),
        supabase.from("finished_products").select("*").eq("weaver_id", w.id),
        supabase.from("payments").select("*").eq("weaver_id", w.id),
        supabase.from("scheme_enrollments").select("*, govt_schemes(name)").eq("weaver_id", w.id),
      ]);

      setYarnList(y.data ?? []);
      setOrders(o.data ?? []);
      setProducts(p.data ?? []);
      setPayments(pay.data ?? []);
      setSchemes(sch.data ?? []);
    })();
  }, [user, role]);

  if (!weaver) {
    return (
      <div>
        <PageHeader title="Weaver 360° Profile" />
        <EmptyState title="Profile not loaded" description="No registered weaver record found for this profile." />
      </div>
    );
  }

  const totalYarn = yarnList.reduce((s, r) => s + Number(r.weight_kg || 0), 0);
  const totalEarned = payments.reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${weaver.full_name} — 360° Profile`}
        description={language === "te" ? "చేనేత కార్మికుడి పూర్తి వివరాలు మరియు చరిత్ర" : "360-degree history of yarn received, loom work orders, production, wages & schemes."}
        actions={<ReadAloudButton text={`${weaver.full_name}, ${t("weaverId")}: ${weaver.code}, ${t("village")}: ${weaver.address || "Mangalagiri"}.`} />}
      />

      {/* Top Banner Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2 border-blue-200 bg-blue-50/40">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="h-16 w-16 rounded-2xl bg-blue-700 text-white font-extrabold text-2xl flex items-center justify-center shrink-0 shadow-md">
              {weaver.full_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">{weaver.full_name}</h2>
                <Badge className="bg-blue-700 text-white font-mono text-xs">{weaver.code}</Badge>
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-4 flex-wrap">
                <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-blue-700" /> {weaver.phone || "—"}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-blue-700" /> {weaver.address || "Mangalagiri Cluster"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/40">
          <CardContent className="p-5 space-y-2">
            <div className="text-xs font-bold text-amber-900 uppercase">360° Key Summary</div>
            <div className="text-xs space-y-1 text-slate-700">
              <div className="flex justify-between"><span>Total Yarn Issued:</span> <span className="font-bold">{totalYarn} kg</span></div>
              <div className="flex justify-between"><span>Work Orders:</span> <span className="font-bold">{orders.length}</span></div>
              <div className="flex justify-between"><span>Total Earnings:</span> <span className="font-bold text-emerald-800">₹{totalEarned.toLocaleString()}</span></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 360° Detail Tabs */}
      <Tabs defaultValue="pass">
        <TabsList className="flex-wrap">
          <TabsTrigger value="pass">ID Pass & QR</TabsTrigger>
          <TabsTrigger value="yarn">Yarn ({yarnList.length})</TabsTrigger>
          <TabsTrigger value="orders">Orders ({orders.length})</TabsTrigger>
          <TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger>
          <TabsTrigger value="schemes">Schemes ({schemes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pass" className="mt-4 max-w-md">
          <WeaverIdCard weaver={weaver} />
        </TabsContent>

        <TabsContent value="yarn" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base font-bold">Yarn Distribution History</CardTitle></CardHeader>
            <CardContent className="p-4 space-y-2">
              {yarnList.map((y) => (
                <div key={y.id} className="p-3 border rounded-xl flex justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{y.yarn_type} ({y.product_type})</div>
                    <div className="text-[10px] text-slate-500">Date: {y.distributed_on}</div>
                  </div>
                  <div className="font-extrabold text-blue-700 text-sm">{y.weight_kg} kg</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base font-bold">Work Orders & Loom History</CardTitle></CardHeader>
            <CardContent className="p-4 space-y-2">
              {orders.map((o) => (
                <div key={o.id} className="p-3 border rounded-xl flex justify-between text-xs items-center">
                  <div>
                    <div className="font-bold text-slate-900">{o.product} ({o.order_no})</div>
                    <div className="text-[10px] text-slate-500">Stage: {o.stage} • Progress: {o.progress}%</div>
                  </div>
                  <Badge variant="outline" className="text-[10px] capitalize">{o.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base font-bold">Wages & Disbursement History</CardTitle></CardHeader>
            <CardContent className="p-4 space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="p-3 border rounded-xl flex justify-between text-xs items-center">
                  <div>
                    <div className="font-bold text-slate-900">{p.notes || "Piece rate weaving"}</div>
                    <div className="text-[10px] text-slate-500">Paid on: {p.paid_on}</div>
                  </div>
                  <div className="font-extrabold text-emerald-700 text-sm">₹{Number(p.amount).toLocaleString()}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schemes" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base font-bold">Enrolled Government Schemes</CardTitle></CardHeader>
            <CardContent className="p-4 space-y-2">
              {schemes.map((s) => (
                <div key={s.id} className="p-3 border rounded-xl flex justify-between text-xs items-center">
                  <div>
                    <div className="font-bold text-slate-900">{s.govt_schemes?.name || "Welfare Scheme"}</div>
                    <div className="text-[10px] text-slate-500">Applied: {s.applied_date}</div>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-800 text-[10px] capitalize">{s.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
