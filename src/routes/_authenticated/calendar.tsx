import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { Calendar as CalendarIcon, Clock, CheckCircle2, AlertTriangle, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { StatusBadge } from "./dashboard";
import { WorkOrderQrDialog } from "@/components/work-order-qr-dialog";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Work Order Calendar — WeaveTrack" }] }),
  component: CalendarPage,
});

function CalendarPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const { t, language } = useLanguage();

  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [qrOrder, setQrOrder] = useState<any | null>(null);

  useEffect(() => {
    (async () => {
      let query = supabase.from("work_orders").select("*, weavers(full_name, code)").order("delivery_date", { ascending: true });
      if (role === "weaver" && user?.id) {
        const { data: w } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
        if (w) query = query.eq("weaver_id", w.id);
      }
      const { data } = await query;
      setOrders(data ?? []);
    })();
  }, [user, role]);

  const today = new Date().toISOString().slice(0, 10);

  const categorized = useMemo(() => {
    const overdue: any[] = [];
    const dueSoon: any[] = [];
    const upcoming: any[] = [];
    const completed: any[] = [];

    orders.forEach((o) => {
      if (o.status === "completed") {
        completed.push(o);
      } else if (o.delivery_date && o.delivery_date < today) {
        overdue.push(o);
      } else if (o.delivery_date && o.delivery_date <= new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)) {
        dueSoon.push(o);
      } else {
        upcoming.push(o);
      }
    });

    return { overdue, dueSoon, upcoming, completed };
  }, [orders, today]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("calendar")}
        description={language === "te" ? "పని ఆర్డర్ల గడువు తేదీలు మరియు క్యాలెండర్" : "Track work order delivery deadlines, upcoming tasks and schedules."}
      />

      <WorkOrderQrDialog order={qrOrder} open={!!qrOrder} onOpenChange={() => setQrOrder(null)} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-red-200 bg-red-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-red-800 uppercase">Overdue Orders</div>
              <div className="text-2xl font-extrabold text-red-950 mt-1">{categorized.overdue.length}</div>
            </div>
            <AlertTriangle className="h-6 w-6 text-red-600" />
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-amber-800 uppercase">Due Soon (3 Days)</div>
              <div className="text-2xl font-extrabold text-amber-950 mt-1">{categorized.dueSoon.length}</div>
            </div>
            <Clock className="h-6 w-6 text-amber-600" />
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-blue-800 uppercase">Upcoming Orders</div>
              <div className="text-2xl font-extrabold text-blue-950 mt-1">{categorized.upcoming.length}</div>
            </div>
            <CalendarIcon className="h-6 w-6 text-blue-600" />
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-emerald-800 uppercase">Completed</div>
              <div className="text-2xl font-extrabold text-emerald-950 mt-1">{categorized.completed.length}</div>
            </div>
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          </CardContent>
        </Card>
      </div>

      {/* Calendar Timeline Categories */}
      <div className="space-y-6">
        {categorized.overdue.length > 0 && (
          <Card className="border-2 border-red-200">
            <CardHeader className="bg-red-50 border-b pb-3">
              <CardTitle className="text-base font-bold text-red-900 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" /> Overdue Work Orders
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 grid gap-3 sm:grid-cols-2">
              {categorized.overdue.map((o) => (
                <OrderCard key={o.id} order={o} onQr={() => setQrOrder(o)} tone="red" />
              ))}
            </CardContent>
          </Card>
        )}

        {categorized.dueSoon.length > 0 && (
          <Card className="border-2 border-amber-200">
            <CardHeader className="bg-amber-50 border-b pb-3">
              <CardTitle className="text-base font-bold text-amber-900 flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-600" /> Due Within 3 Days
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 grid gap-3 sm:grid-cols-2">
              {categorized.dueSoon.map((o) => (
                <OrderCard key={o.id} order={o} onQr={() => setQrOrder(o)} tone="amber" />
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="border-b pb-3">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-blue-700" /> All Scheduled Work Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {orders.length === 0 ? (
              <EmptyState title="No scheduled work orders" description="Work orders will appear here on delivery schedule." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {orders.map((o) => (
                  <OrderCard key={o.id} order={o} onQr={() => setQrOrder(o)} tone="blue" />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OrderCard({ order, onQr, tone }: { order: any; onQr: () => void; tone: "red" | "amber" | "blue" }) {
  const borderMap = {
    red: "border-red-200 bg-red-50/30",
    amber: "border-amber-200 bg-amber-50/30",
    blue: "border-slate-200 bg-white",
  };

  return (
    <div className={`p-4 rounded-xl border-2 ${borderMap[tone]} space-y-2 shadow-sm`}>
      <div className="flex items-center justify-between">
        <Badge className="bg-blue-700 text-white font-mono text-[10px]">{order.order_no}</Badge>
        <StatusBadge status={order.status || "in_progress"} />
      </div>

      <div className="font-extrabold text-slate-900 text-sm">{order.product}</div>

      <div className="text-xs text-slate-600 space-y-0.5">
        <div>Weaver: <span className="font-bold text-slate-800">{order.weavers?.full_name || "—"}</span></div>
        <div>Target Date: <span className="font-bold font-mono text-blue-900">{order.delivery_date || "Not Set"}</span></div>
        <div className="capitalize text-[11px] text-slate-500">Stage: {(order.stage || "weaving").replace(/_/g, " ")}</div>
      </div>

      <div className="pt-2 border-t flex justify-end">
        <Button size="sm" variant="outline" onClick={onQr} className="text-xs font-bold gap-1 border-blue-200 text-blue-900">
          Work Order QR
        </Button>
      </div>
    </div>
  );
}
