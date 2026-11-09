const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** True when the value is a well-formed UUID string. */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

export function isValidUuid(value: string | null | undefined): boolean {
  return isUuid(value);
}

/** Safe value for nullable UUID columns. */
export function uuidOrNull(value: unknown): string | null {
  return isUuid(value) ? value.trim() : null;
}

export function sanitizeUuid(value: string | null | undefined): string | null {
  return uuidOrNull(value);
}

/** Strips empty strings and invalid UUIDs from the listed columns. */
export function sanitizeUuids<T extends Record<string, any>>(
  row: T,
  keys: (keyof T)[],
): T {
  const out: Record<string, any> = { ...row };
  for (const key of keys) out[key as string] = uuidOrNull(row[key]);
  return out as T;
}

export function formatUuidError(errorMsg: string, lang: "en" | "te" = "en"): string {
  if (errorMsg.includes("invalid input syntax for type uuid")) {
    return lang === "te"
      ? "దయచేసి చెల్లుబాటు అయ్యే వివరాలను/నేత కార్మికుడిని ఎంచుకోండి."
      : "Please select a valid weaver or record ID.";
  }
  return errorMsg;
}

/** Positive-number guard for quantities and amounts. */
export function isPositiveNumber(value: unknown): boolean {
  const number = Number(value);
  return Number.isFinite(number) && number > 0;
}
