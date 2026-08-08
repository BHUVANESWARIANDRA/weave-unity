import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type NotificationCategory =
  | "general"
  | "low_stock"
  | "yarn_received"
  | "work_order"
  | "production"
  | "finished_product"
  | "payment"
  | "scheme"
  | "due_soon";

export type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  category: NotificationCategory;
  link: string | null;
  read: boolean;
  created_at: string;
};

export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  general: "General",
  low_stock: "Low Yarn Stock",
  yarn_received: "Yarn Received",
  work_order: "Work Orders",
  production: "Production",
  finished_product: "Finished Products",
  payment: "Payments",
  scheme: "Schemes",
  due_soon: "Due Tomorrow",
};

/** Live notifications for the signed-in user only. */
export function useNotifications(userId: string | undefined) {
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) {
      setRows([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200);
    setRows((data ?? []) as NotificationRow[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: only rows belonging to this user
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        () => {
          load();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, load]);

  const unread = rows.filter((r) => !r.read).length;

  const markRead = useCallback(
    async (id: string) => {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, read: true } : r)));
      await supabase.from("notifications").update({ read: true }).eq("id", id);
    },
    [],
  );

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    setRows((prev) => prev.map((r) => ({ ...r, read: true })));
    await supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
  }, [userId]);

  const remove = useCallback(async (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
    await supabase.from("notifications").delete().eq("id", id);
  }, []);

  const clearRead = useCallback(async () => {
    if (!userId) return;
    setRows((prev) => prev.filter((r) => !r.read));
    await supabase.from("notifications").delete().eq("user_id", userId).eq("read", true);
  }, [userId]);

  return { rows, loading, unread, reload: load, markRead, markAllRead, remove, clearRead };
}
