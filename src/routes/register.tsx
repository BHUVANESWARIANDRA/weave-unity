import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2, Mail, Lock, User, Building2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrandPanel, GoogleIcon, WeaveMark } from "@/components/brand";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create account — WeaveTrack" },
      { name: "description", content: "Register your WeaveTrack cooperative workspace account." },
    ],
  }),
  component: RegisterPage,
});

type Role = "officer" | "weaver" | "admin" | "government";

function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [society, setSociety] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("weaver");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName, society_name: society, role },
        },
      });
      if (error) throw error;
      if (data.session) {
        toast.success("Account created");
        navigate({ to: "/dashboard" });
      } else {
        toast.success("Check your email to confirm your account");
        navigate({ to: "/login" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) toast.error(result.error.message || "Google sign-in failed");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster />
      <div className="grid min-h-screen lg:grid-cols-2">
        <BrandPanel />
        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <WeaveMark />
              </div>
              <div>
                <div className="text-lg font-semibold tracking-tight">WeaveTrack</div>
                <div className="text-xs text-muted-foreground">Handloom Cooperative Suite</div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight">Create your account</h2>
              <p className="text-sm text-muted-foreground">
                Register to join your cooperative's production workspace.
              </p>
            </div>

            <div className="mt-6">
              <Button type="button" variant="outline" className="w-full h-11"
                onClick={handleGoogle} disabled={googleLoading || loading}>
                {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                <span className="ml-2">Continue with Google</span>
              </Button>
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs uppercase tracking-wider text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="name" required value={fullName} onChange={(e) => setFullName(e.target.value)}
                    placeholder="S. Lakshmi" className="h-11 pl-9" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="society">Society name</Label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="society" value={society} onChange={(e) => setSociety(e.target.value)}
                    placeholder="Rayavaram Cotton Handloom Weavers" className="h-11 pl-9" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                  <SelectTrigger id="role" className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="officer">Society Officer</SelectItem>
                    <SelectItem value="weaver">Weaver</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                    <SelectItem value="government">Government Officer (read-only)</SelectItem>
                  </SelectContent>

                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@society.coop" className="h-11 pl-9" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" required minLength={6} value={password}
                    onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className="h-11 pl-9" />
                </div>
              </div>
              <Button type="submit" disabled={loading}
                className="w-full h-11 bg-[color:var(--accent-orange)] text-[color:var(--accent-orange-foreground)] hover:brightness-95">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already registered?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
