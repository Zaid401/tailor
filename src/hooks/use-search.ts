"use client";

import { useEffect, useState } from "react";

import type { SearchResponse } from "@/app/api/search/route";
import { useDebouncedValue } from "./use-debounced-value";

const EMPTY: SearchResponse = { customers: [], orders: [] };

/** Debounced call to /api/search; stale responses are discarded. */
export function useSearch(query: string, scope?: "customers") {
  const debounced = useDebouncedValue(query.trim(), 180);
  const [state, setState] = useState<{ key: string; data: SearchResponse; error: boolean }>({
    key: "",
    data: EMPTY,
    error: false,
  });

  useEffect(() => {
    if (!debounced) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ q: debounced });
    if (scope) params.set("scope", scope);
    fetch(`/api/search?${params}`, { signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<SearchResponse>) : Promise.reject(new Error(String(r.status)))))
      .then((data) => setState({ key: debounced, data, error: false }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setState({ key: debounced, data: EMPTY, error: true });
      });
    return () => controller.abort();
  }, [debounced, scope]);

  const settled = !debounced || state.key === debounced;
  return {
    data: debounced && state.key === debounced ? state.data : EMPTY,
    loading: Boolean(query.trim()) && !settled,
    error: settled && state.error,
  };
}
