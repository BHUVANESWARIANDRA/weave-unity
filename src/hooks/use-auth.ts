import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "admin" | "officer" | "weaver" | "government";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { user, loading };
}

export function useProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<{
    full_name: string | null;
    society_name: string | null;
    phone: string | null;
    avatar_url: string | null;
  } | null>(null);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("profiles")
      .select("full_name, society_name, phone, avatar_url")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => setProfile(data));
  }, [userId]);

  return profile;
}

export function useUserRoles(userId: string | undefined) {
  const [roles, setRoles] = useState<UserRole[]>([]);
  useEffect(() => {
    if (!userId) {
      setRoles([]);
      return;
    }
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .then(({ data }) => setRoles((data ?? []).map((r) => r.role as UserRole)));
  }, [userId]);
  return roles;
}

// Priority: admin > officer > government > weaver
export function primaryRole(roles: UserRole[]): UserRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("officer")) return "officer";
  if (roles.includes("government")) return "government";
  return "weaver";
}

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Administrator",
  officer: "Society Officer",
  weaver: "Weaver",
  government: "Government Officer",
};
