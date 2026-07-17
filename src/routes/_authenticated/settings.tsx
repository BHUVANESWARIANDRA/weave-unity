import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — WeaveTrack" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ full_name: "", society_name: "", phone: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name, society_name, phone").eq("id", user.id).maybeSingle()
      .then(({ data }) => data && setForm({ full_name: data.full_name || "", society_name: data.society_name || "", phone: data.phone || "" }));
  }, [user]);

  async function save() {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(form).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  }

  return (
    <div>
      <PageHeader title="Settings" description="Manage your account and cooperative profile." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5"><Label>Email</Label><Input value={user?.email || ""} disabled /></div>
            <div className="space-y-1.5"><Label>Full name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Society name</Label><Input value={form.society_name} onChange={(e) => setForm({ ...form, society_name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <Button onClick={save} disabled={saving} className="bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)]">
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>About WeaveTrack</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>WeaveTrack is a production management system for Handloom Cooperative Societies.</p>
            <p>Track NHDC yarn receipt, weaver allocation, production status, quality, dispatch and weaver payments — all in one place.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
