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

export function useUserRoles(userOrId: User | null | string | undefined) {
  const [roles, setRoles] = useState<UserRole[]>([]);

  const userId = typeof userOrId === "string" ? userOrId : userOrId?.id;
  const initialMetaRole = typeof userOrId === "object" ? (userOrId?.user_metadata?.role as UserRole) : undefined;

  useEffect(() => {
    if (!userId) {
      setRoles([]);
      return;
    }
    const currentUserId = userId;

    let isMounted = true;

    async function loadRoles() {
      let resolvedMetaRole = initialMetaRole;
      // If we only got a string ID, check current session to extract user_metadata.role
      if (!resolvedMetaRole) {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData.session?.user && sessionData.session.user.id === currentUserId) {
            resolvedMetaRole = sessionData.session.user.user_metadata?.role as UserRole;
          }
        } catch {
          // Ignore session fetch error
        }
      }

      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", currentUserId);

        if (!isMounted) return;

        if (!error && data && data.length > 0) {
          const dbRoles = data.map((r) => r.role as UserRole);
          setRoles(dbRoles);
        } else if (resolvedMetaRole && resolvedMetaRole !== "admin") {
          // Fallback to metaRole (officer, government, weaver) if DB trigger is still settling
          setRoles([resolvedMetaRole]);
        } else {
          setRoles(["weaver"]);
        }
      } catch {
        if (!isMounted) return;
        if (resolvedMetaRole && resolvedMetaRole !== "admin") {
          setRoles([resolvedMetaRole]);
        } else {
          setRoles(["weaver"]);
        }
      }
    }

    loadRoles();

    return () => {
      isMounted = false;
    };
  }, [userId, initialMetaRole]);

  return roles;
}

// Priority: admin > officer > government > weaver
export function primaryRole(roles: UserRole[]): UserRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("officer")) return "officer";
  if (roles.includes("government")) return "government";
  if (roles.includes("weaver")) return "weaver";
  return "weaver";
}

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Administrator",
  officer: "Society Officer",
  weaver: "Weaver",
  government: "Government Officer",
};
