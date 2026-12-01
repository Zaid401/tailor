/**
 * Formatting helpers. The shop operates in India, so dates and money are
 * rendered for the en-IN locale and the Asia/Kolkata time zone.
 */

const TIME_ZONE = "Asia/Kolkata";

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const longDateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

const currencyFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** Parse a Postgres `date` (YYYY-MM-DD) as a calendar day, not a UTC instant. */
function parseDateOnly(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 6, 30)); // midday IST, safe from TZ shifts
}

function toDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDateOnly(value) : new Date(value);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return dateFmt.format(toDate(value));
}

export function formatLongDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return longDateFmt.format(toDate(value));
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return dateTimeFmt.format(toDate(value));
}

export function formatCurrency(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return currencyFmt.format(Number.isFinite(n) ? n : 0);
}

/** Today's date in the shop's time zone, as YYYY-MM-DD. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseDateOnly(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from today until `iso` (negative when in the past). */
export function daysUntil(iso: string): number {
  const today = parseDateOnly(todayISO()).getTime();
  return Math.round((parseDateOnly(iso).getTime() - today) / 86_400_000);
}

export function relativeDays(iso: string): string {
  const d = daysUntil(iso);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  if (d < 0) return `${Math.abs(d)} days overdue`;
  return `In ${d} days`;
}

/** 9876543210 → "98765 43210" (the way numbers are read out in India). */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "—";
  return /^\d{10}$/.test(phone) ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}

export function customerCode(n: number | null | undefined): string {
  return n == null ? "—" : `C-${String(n).padStart(4, "0")}`;
}

export function orderCode(n: number | null | undefined): string {
  return n == null ? "—" : `#${n}`;
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}
