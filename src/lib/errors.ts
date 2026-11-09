import { toast } from "sonner";

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/**
 * Maps a raw Supabase/Postgres error onto a friendly, translated message.
 * The raw error is kept in the developer console only.
 */
export function friendlyError(error: unknown, t: Translate): string {
  const err = error as { message?: string; code?: string; status?: number } | null;
  const message = (err?.message || "").toLowerCase();
  const code = err?.code || "";

  if (typeof console !== "undefined") console.error("[WeaveTrack]", error);

  if (!err) return t("error.unknown");

  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("load failed")
  ) {
    return t("error.network");
  }

  if (
    message.includes("row-level security") ||
    message.includes("permission denied") ||
    code === "42501"
  ) {
    return t("error.permission");
  }

  if (
    message.includes("jwt") ||
    message.includes("not authenticated") ||
    message.includes("invalid login credentials") ||
    err.status === 401
  ) {
    return message.includes("invalid login credentials")
      ? t("error.auth")
      : t("error.auth");
  }

  // invalid input syntax for type uuid: ""
  if (message.includes("invalid input syntax for type uuid")) {
    return t("validation.invalidRecord");
  }

  if (code === "23502" || message.includes("null value in column")) {
    return t("validation.required");
  }

  if (code === "23503" || message.includes("violates foreign key")) {
    return t("validation.invalidRecord");
  }

  if (code === "23505" || code === "23514" || message.includes("check constraint")) {
    return t("validation.required");
  }

  if (code === "23515" || code === "23000" || code === "23509") {
    return t("error.database");
  }

  if (code.startsWith("22") || code.startsWith("23") || code.startsWith("42")) {
    return t("error.database");
  }

  return t("error.database");
}

/** Shows a friendly toast for an error and returns the message. */
export function toastError(error: unknown, t: Translate): string {
  const msg = friendlyError(error, t);
  toast.error(msg);
  return msg;
}
