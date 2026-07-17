import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports & Analytics — WeaveTrack" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const [byMonth, setByMonth] = useState<any[]>([]);
  const [byWeaver, setByWeaver] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: prod } = await supabase.from("finished_products").select("finished_on, quantity, weavers(full_name)");
      const monthMap: Record<string, number> = {};
      const weaverMap: Record<string, number> = {};
      (prod ?? []).forEach((p: any) => {
        const m = (p.finished_on || "").slice(0, 7);
        monthMap[m] = (monthMap[m] || 0) + Number(p.quantity || 0);
        const w = p.weavers?.full_name || "Unassigned";
        weaverMap[w] = (weaverMap[w] || 0) + Number(p.quantity || 0);
      });
      setByMonth(Object.entries(monthMap).sort().map(([m, v]) => ({ m, v })));
      setByWeaver(Object.entries(weaverMap).map(([name, value]) => ({ name, value })).slice(0, 8));
    })();
  }, []);

  return (
    <div>
      <PageHeader title="Reports & Analytics" description="Cooperative-wide production and payment insights." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Production by Month</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="m" fontSize={12} /><YAxis fontSize={12} /><Tooltip />
                <Line type="monotone" dataKey="v" stroke="var(--brand)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top Weavers by Output</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byWeaver}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={12} /><Tooltip />
                <Bar dataKey="value" fill="var(--accent-orange)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
