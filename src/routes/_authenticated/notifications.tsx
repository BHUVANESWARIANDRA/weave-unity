import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bell, Check, Trash2, Search, RefreshCw, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useNotifications, CATEGORY_LABEL, type NotificationCategory } from "@/hooks/use-notifications";
import { CATEGORY_ICON, timeAgo } from "@/components/notification-bell";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — WeaveTrack" },
      { name: "description", content: "Live cooperative alerts: yarn stock, work orders, production stages, payments and government scheme decisions." },
      { property: "og:title", content: "Notifications — WeaveTrack" },
      { property: "og:description", content: "Live cooperative alerts for admins, society officers and weavers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

const CATEGORIES = Object.keys(CATEGORY_LABEL) as NotificationCategory[];

function NotificationsPage() {
  const { user } = useAuth();
  const { rows, loading, unread, reload, markRead, markAllRead, remove, clearRead } = useNotifications(user?.id);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((n) => {
      if (category !== "all" && n.category !== category) return false;
      if (status === "unread" && n.read) return false;
      if (status === "read" && !n.read) return false;
      if (q && !(`${n.title} ${n.body ?? ""}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [rows, query, category, status]);

  async function checkDue() {
    const { data, error } = await supabase.rpc("notify_due_tomorrow");
    if (error) return toast.error(error.message);
    toast.success(data ? `${data} due-tomorrow alert(s) generated` : "No work orders due tomorrow");
    reload();
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Cooperative alerts and system updates, delivered live."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={checkDue}>
              <CalendarClock className="mr-1 h-4 w-4" />Check due tomorrow
            </Button>
            <Button variant="outline" onClick={reload}>
              <RefreshCw className="mr-1 h-4 w-4" />Refresh
            </Button>
            <Button variant="outline" onClick={clearRead}>
              <Trash2 className="mr-1 h-4 w-4" />Clear read
            </Button>
            <Button onClick={markAllRead} disabled={unread === 0}>
              <Check className="mr-1 h-4 w-4" />Mark all read
            </Button>
          </div>
        }
      />

      <Card className="mb-4">
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[12rem] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search notifications…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[13rem]"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{CATEGORY_LABEL[c]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[10rem]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="unread">Unread ({unread})</SelectItem>
              <SelectItem value="read">Read</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading notifications…</p>
      ) : filtered.length === 0 ? (
        <EmptyState title="You're all caught up" description="No notifications match these filters." />
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => {
            const Icon = CATEGORY_ICON[n.category] ?? Bell;
            return (
              <Card key={n.id} className={cn(!n.read && "border-primary/40 bg-primary/5")}>
                <CardContent className="flex items-start gap-3 p-4">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn("text-sm", !n.read && "font-semibold")}>{n.title}</p>
                      <Badge variant="secondary" className="text-[10px]">{CATEGORY_LABEL[n.category] ?? "General"}</Badge>
                      <span className="ml-auto text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
                    </div>
                    {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {n.link && (
                        <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                          <Link to={n.link} onClick={() => !n.read && markRead(n.id)}>Open</Link>
                        </Button>
                      )}
                      {!n.read && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => markRead(n.id)}>
                          <Check className="mr-1 h-3.5 w-3.5" />Mark as read
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => remove(n.id)}>
                        <Trash2 className="mr-1 h-3.5 w-3.5" />Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
