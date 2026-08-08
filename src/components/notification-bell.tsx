import { Link } from "@tanstack/react-router";
import {
  Bell, AlertTriangle, PackagePlus, ClipboardList, Activity,
  ShoppingBag, Wallet, Landmark, CalendarClock, Check,
} from "lucide-react";
import type { NotificationCategory, NotificationRow } from "@/hooks/use-notifications";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON: Record<NotificationCategory, any> = {
  general: Bell,
  low_stock: AlertTriangle,
  yarn_received: PackagePlus,
  work_order: ClipboardList,
  production: Activity,
  finished_product: ShoppingBag,
  payment: Wallet,
  scheme: Landmark,
  due_soon: CalendarClock,
};

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function NotificationBell({
  rows, unread, onMarkRead, onMarkAllRead,
}: {
  rows: NotificationRow[];
  unread: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  const recent = rows.slice(0, 8);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="relative rounded-full p-2 hover:bg-muted" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">Notifications</span>
          {unread > 0 && (
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onMarkAllRead}>
              <Check className="mr-1 h-3.5 w-3.5" />Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {recent.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">No notifications yet.</p>
          ) : (
            recent.map((n) => {
              const Icon = CATEGORY_ICON[n.category] ?? Bell;
              return (
                <Link
                  key={n.id}
                  to={n.link || "/notifications"}
                  onClick={() => !n.read && onMarkRead(n.id)}
                  className={cn(
                    "flex gap-3 border-b px-3 py-2.5 last:border-b-0 hover:bg-muted/60",
                    !n.read && "bg-primary/5",
                  )}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className={cn("truncate text-sm", !n.read && "font-semibold")}>{n.title}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</span>
                    </span>
                    {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>}
                  </span>
                </Link>
              );
            })
          )}
        </div>
        <div className="border-t p-2">
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link to="/notifications">View all notifications</Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
