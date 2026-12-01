const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Escape user text for use inside a PostgREST ilike pattern. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Read a single string from Next.js searchParams. */
export function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export function pageParam(value: string | string[] | undefined): number {
  const n = Number.parseInt(param(value), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000) : 1;
}
