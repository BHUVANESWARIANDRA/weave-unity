import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole, ROLE_LABEL, type UserRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/_authenticated/user-management")({
  head: () => ({ meta: [{ title: "User Management — WeaveTrack" }] }),
  component: UserManagementPage,
});

type Row = { id: string; full_name: string | null; society_name: string | null; phone: string | null; role: UserRole };

function UserManagementPage() {
  const { user } = useAuth();
  const myRoles = useUserRoles(user?.id);
  const isAdmin = primaryRole(myRoles) === "admin";
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");

  async function load() {
    const [{ data: profiles }, { data: userRoles }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, society_name, phone"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    const roleMap = new Map<string, UserRole>();
    (userRoles ?? []).forEach((r: any) => roleMap.set(r.user_id, r.role));
    setRows((profiles ?? []).map((p: any) => ({ ...p, role: roleMap.get(p.id) ?? "weaver" })));
  }

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  async function changeRole(userId: string, role: UserRole) {
    const { error: del } = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (del) return toast.error(del.message);
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
    if (error) return toast.error(error.message);
    toast.success("Role updated");
    load();
  }

  if (!isAdmin) {
    return (
      <div>
        <PageHeader title="User Management" description="Admin-only access." />
        <EmptyState title="Access denied" description="You need administrator privileges to manage users." />
      </div>
    );
  }

  const filtered = rows.filter((r) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return (r.full_name || "").toLowerCase().includes(s) || (r.society_name || "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-4">
      <PageHeader title="User Management" description="Assign roles across the cooperative workspace." />
      <div className="flex items-center gap-3">
        <Input placeholder="Search by name or society…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
        <Badge variant="secondary" className="rounded-full">{filtered.length} users</Badge>
      </div>
      {filtered.length === 0 ? (
        <EmptyState title="No users" description="No user profiles found." />
      ) : (
        <Card><CardContent className="p-0 overflow-x-auto"><Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Society</TableHead><TableHead>Phone</TableHead>
            <TableHead>Current Role</TableHead><TableHead>Change Role</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.full_name || "—"}</TableCell>
                <TableCell>{r.society_name || "—"}</TableCell>
                <TableCell>{r.phone || "—"}</TableCell>
                <TableCell><Badge className="rounded-full">{ROLE_LABEL[r.role]}</Badge></TableCell>
                <TableCell>
                  {r.id === user?.id ? (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldAlert className="h-3.5 w-3.5" />You</span>
                  ) : (
                    <Select value={r.role} onValueChange={(v) => changeRole(r.id, v as UserRole)}>
                      <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrator</SelectItem>
                        <SelectItem value="officer">Society Officer</SelectItem>
                        <SelectItem value="weaver">Weaver</SelectItem>
                        <SelectItem value="government">Government Officer</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table></CardContent></Card>
      )}
    </div>
  );
}
