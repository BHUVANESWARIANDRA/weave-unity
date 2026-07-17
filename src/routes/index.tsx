import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WeaveTrack — Handloom Cooperative Suite" },
      {
        name: "description",
        content:
          "Production management for Handloom Cooperative Societies — from NHDC yarn receipt to dispatch.",
      },
    ],
  }),
  component: IndexRedirect,
});

function IndexRedirect() {
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setTarget(data.session ? "/dashboard" : "/login");
    });
    return () => {
      mounted = false;
    };
  }, []);
  if (!target) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  return <Navigate to={target} />;
}
