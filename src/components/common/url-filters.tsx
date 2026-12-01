"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** Update one or more query params, always resetting pagination. */
function useSetParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function setParams(updates: Record<string, string | null>) {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    sp.delete("page");
    sp.delete("deleted");
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return { setParams, pending, searchParams };
}

export function UrlSearchInput({
  name = "q",
  placeholder,
  className,
  autoFocus,
}: {
  name?: string;
  placeholder: string;
  className?: string;
  autoFocus?: boolean;
}) {
  const { setParams, pending, searchParams } = useSetParams();
  const current = searchParams.get(name) ?? "";
  const [value, setValue] = useState(current);
  const lastPushed = useRef(current);

  // Keep the box in sync when the URL changes elsewhere (e.g. back button).
  useEffect(() => {
    if (current !== lastPushed.current) {
      lastPushed.current = current;
      setValue(current);
    }
  }, [current]);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed === lastPushed.current) return;
    const t = setTimeout(() => {
      lastPushed.current = trimmed;
      setParams({ [name]: trimmed || null });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={cn("relative w-full sm:max-w-xs", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="bg-card pr-8 pl-8"
        aria-label={placeholder}
        inputMode="search"
      />
      {pending ? (
        <Loader2 className="absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
      ) : value ? (
        <button
          type="button"
          onClick={() => setValue("")}
          className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Clear search"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function UrlSelect({
  name,
  options,
  placeholder,
  allLabel,
  className,
  defaultValue,
}: {
  name: string;
  options: { value: string; label: string }[];
  placeholder: string;
  allLabel?: string;
  className?: string;
  /** Value used when the param is absent (not written to the URL). */
  defaultValue?: string;
}) {
  const { setParams, searchParams } = useSetParams();
  const ALL = "__all__";
  const current = searchParams.get(name) ?? defaultValue ?? ALL;

  return (
    <Select
      value={current}
      onValueChange={(v) => setParams({ [name]: v === ALL || v === defaultValue ? null : v })}
    >
      <SelectTrigger className={cn("w-full bg-card sm:w-auto sm:min-w-36", className)} aria-label={placeholder}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent align="end">
        {allLabel ? <SelectItem value={ALL}>{allLabel}</SelectItem> : null}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function UrlDateInput({ name, label, className }: { name: string; label: string; className?: string }) {
  const { setParams, searchParams } = useSetParams();
  return (
    <label className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}>
      <span className="shrink-0">{label}</span>
      <Input
        type="date"
        value={searchParams.get(name) ?? ""}
        onChange={(e) => setParams({ [name]: e.target.value || null })}
        className="num w-full bg-card sm:w-38"
      />
    </label>
  );
}

export function ClearFilters({ names }: { names: string[] }) {
  const { setParams, searchParams } = useSetParams();
  const active = names.some((n) => searchParams.get(n));
  if (!active) return null;
  return (
    <button
      type="button"
      onClick={() => setParams(Object.fromEntries(names.map((n) => [n, null])))}
      className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <X className="size-3.5" />
      Clear
    </button>
  );
}
