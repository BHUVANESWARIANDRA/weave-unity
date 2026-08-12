const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** True when the value is a well-formed UUID string. */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

/**
 * Safe value for a nullable uuid column: never sends "" (which Postgres
 * rejects with `invalid input syntax for type uuid: ""`).
 */
export function uuidOrNull(value: unknown): string | null {
  return isUuid(value) ? (value as string).trim() : null;
}

/** Strips empty strings / invalid uuids from the listed uuid columns. */
export function sanitizeUuids<T extends Record<string, any>>(
  row: T,
  keys: (keyof T)[],
): T {
  const out: Record<string, any> = { ...row };
  for (const k of keys) out[k as string] = uuidOrNull(row[k]);
  return out as T;
}

/** Positive-number guard for quantities/amounts. */
export function isPositiveNumber(value: unknown): boolean {
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
}
