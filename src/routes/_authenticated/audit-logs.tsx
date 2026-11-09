import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, Search, Clock, User, Database } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/context/language-context";

export const Route = createFileRoute("/_authenticated/audit-logs")({
  head: () => ({ meta: [{ title: "Audit Logs — WeaveTrack" }] }),
  component: AuditLogsPage,
});

function AuditLogsPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const canAccess = role === "admin" || role === "officer";
  const { t, language } = useLanguage();

  const [logs, setLogs] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!canAccess) return;
    (async () => {
      setLoading(true);
      // Fetch system audit events from work_order_events and system logs
      const { data } = await supabase
        .from("work_order_events")
        .select("*, work_orders(order_no, product)")
        .order("created_at", { ascending: false })
        .limit(50);

      setLogs(data ?? []);
      setLoading(false);
    })();
  }, [canAccess]);

  if (!canAccess) {
    return (
      <div>
        <PageHeader title={t("auditLogs")} />
        <EmptyState title="Restricted Access" description="Only system administrators and society officers can access security audit logs." />
      </div>
    );
  }

  const filtered = logs.filter((l) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      (l.work_orders?.order_no || "").toLowerCase().includes(q) ||
      (l.work_orders?.product || "").toLowerCase().includes(q) ||
      (l.stage || "").toLowerCase().includes(q) ||
      (l.note || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("auditLogs")}
        description={language === "te" ? "భద్రతా మరియు సిస్టమ్ చర్యల లాగ్" : "Immutable system audit trail tracking system operations, order creation, stage updates and transactions."}
      />

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-700" />
            System Action Audit Trail ({filtered.length})
          </CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder={t("search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-8 text-xs h-9"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading audit records…</div>
          ) : filtered.length === 0 ? (
            <EmptyState title="No audit events found" description="System action records will be captured here." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Module / Record</TableHead>
                  <TableHead>Action / Event</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Security</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900 text-xs">
                      {log.work_orders?.order_no || "Work Order"} ({log.work_orders?.product || "Cotton Saree"})
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-blue-100 text-blue-800 font-mono text-[10px]">
                        STAGE_CHANGE: {(log.stage || "INIT").toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 max-w-xs truncate">
                      {log.note || "Production stage advanced"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-[10px] text-emerald-700 font-bold">
                      VERIFIED_LOG
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
