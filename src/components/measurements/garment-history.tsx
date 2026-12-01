import Link from "next/link";
import { ChevronRight, Copy, Eye, Pencil, Printer } from "lucide-react";

import { Tag } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { MeasurementOverview } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { garmentLabel, parseMeasurementEntries } from "@/lib/garments";
import { MeasurementValues } from "./measurement-values";

function IconAction({ href, label, icon: Icon, external }: { href: string; label: string; icon: typeof Eye; external?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="ghost" size="icon-sm" aria-label={label}>
          <Link href={href} target={external ? "_blank" : undefined} rel={external ? "noopener" : undefined}>
            <Icon />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * One garment's measurement history: the latest version's values up front
 * (that's what the tailor needs when a customer walks in), older versions
 * one click away.
 */
export function GarmentHistory({ versions }: { versions: MeasurementOverview[] }) {
  const [latest, ...older] = versions;
  if (!latest) return null;
  const entries = parseMeasurementEntries(latest.measurements);
  const label = garmentLabel(latest.garment_type ?? "", latest.custom_garment_name);

  return (
    <article className="border-b last:border-b-0">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3.5 pb-3">
        {/* basis-56 lets the actions wrap below the title on narrow screens instead of truncating it. */}
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
            <Tag tone="accent">v{latest.version_number} · Latest</Tag>
          </div>
          <p className="num mt-0.5 text-xs text-muted-foreground">
            Measured {formatDate(latest.created_at)}
            {latest.updated_at && latest.created_at && latest.updated_at.slice(0, 16) !== latest.created_at.slice(0, 16)
              ? ` · corrected ${formatDate(latest.updated_at)}`
              : ""}
            {versions.length > 1 ? ` · ${versions.length} versions` : ""}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <IconAction href={`/print/measurements/${latest.id}`} label="Print slip" icon={Printer} external />
          <IconAction href={`/measurements/${latest.id}/edit`} label="Correct this version" icon={Pencil} />
          <IconAction href={`/measurements/${latest.id}`} label="View details" icon={Eye} />
          <Button asChild variant="outline" size="sm" className="ml-1">
            <Link href={`/measurements/new?from=${latest.id}`}>
              <Copy /> New version
            </Link>
          </Button>
        </div>
      </header>

      <div className="px-4 pb-4">
        <MeasurementValues entries={entries} unit={latest.measurement_unit ?? "in"} dense />
        {latest.notes ? (
          <p className="mt-2.5 rounded-md bg-subtle px-3 py-2 text-[13px] text-foreground">
            <span className="text-muted-foreground">Notes: </span>
            {latest.notes}
          </p>
        ) : null}
      </div>

      {older.length > 0 ? (
        <details className="group border-t">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 px-4 py-2 text-xs font-medium text-muted-foreground select-none hover:text-foreground [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" />
            Previous versions ({older.length})
          </summary>
          <ul className="divide-y border-t bg-subtle/60">
            {older.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-4 py-2 pl-9 text-[13px]">
                <Tag>v{v.version_number}</Tag>
                <span className="num w-24 shrink-0 text-muted-foreground">{formatDate(v.created_at)}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{v.notes || "Previous"}</span>
                <div className="flex items-center gap-0.5">
                  <IconAction href={`/measurements/new?from=${v.id}`} label="Copy into a new version" icon={Copy} />
                  <IconAction href={`/measurements/${v.id}/edit`} label="Correct this version" icon={Pencil} />
                  <IconAction href={`/measurements/${v.id}`} label="View" icon={Eye} />
                </div>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </article>
  );
}

/** Group a customer's records (already sorted by garment, version desc) by garment, most recently measured first. */
export function groupByGarment(records: MeasurementOverview[]): MeasurementOverview[][] {
  const groups = new Map<string, MeasurementOverview[]>();
  for (const r of records) {
    const key = r.garment_key ?? r.id!;
    const list = groups.get(key) ?? [];
    list.push(r);
    groups.set(key, list);
  }
  return [...groups.values()]
    .map((list) => list.sort((a, b) => (b.version_number ?? 0) - (a.version_number ?? 0)))
    .sort((a, b) => (b[0].created_at ?? "").localeCompare(a[0].created_at ?? ""));
}
