import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({ meta: [{ title: "Notifications — WeaveTrack" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const [rows, setRows] = useState<any[]>([]);
  async function load() {
    const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function markAll() {
    await supabase.from("notifications").update({ read: true }).eq("read", false);
    load();
  }

  return (
    <div>
      <PageHeader title="Notifications" description="Cooperative alerts and system updates."
        actions={<Button variant="outline" onClick={markAll}><Check className="mr-1 h-4 w-4" />Mark all read</Button>} />
      {rows.length === 0 ? <EmptyState title="You're all caught up" description="No notifications yet." /> : (
        <div className="space-y-2">
          {rows.map((n) => (
            <Card key={n.id} className={cn(!n.read && "border-primary/40 bg-primary/5")}>
              <CardContent className="flex items-start gap-3 p-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Bell className="h-4 w-4" /></div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{n.title}</p>
                    <span className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString()}</span>
                  </div>
                  {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
