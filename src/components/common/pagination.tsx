import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PaginationProps {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
  noun?: string;
}

function hrefFor(basePath: string, searchParams: PaginationProps["searchParams"], page: number) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (k === "page" || v == null) continue;
    const value = Array.isArray(v) ? v[0] : v;
    if (value) sp.set(k, value);
  }
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function Pagination({ page, pageCount, total, pageSize, basePath, searchParams, noun = "results" }: PaginationProps) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-muted-foreground">
      <p className="num">
        {from}–{to} of {total} {noun}
      </p>
      {pageCount > 1 ? (
        <div className="flex items-center gap-1">
          <span className="num mr-2 hidden sm:inline">
            Page {page} of {pageCount}
          </span>
          {page > 1 ? (
            <Button asChild variant="outline" size="icon-sm" aria-label="Previous page">
              <Link href={hrefFor(basePath, searchParams, page - 1)} scroll={false}>
                <ChevronLeft />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="icon-sm" disabled aria-label="Previous page">
              <ChevronLeft />
            </Button>
          )}
          {page < pageCount ? (
            <Button asChild variant="outline" size="icon-sm" aria-label="Next page">
              <Link href={hrefFor(basePath, searchParams, page + 1)} scroll={false}>
                <ChevronRight />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="icon-sm" disabled aria-label="Next page">
              <ChevronRight />
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
