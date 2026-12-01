import { formatMeasurement, UNIT_LABELS, type MeasurementEntry, type MeasurementUnit } from "@/lib/garments";
import { cn } from "@/lib/utils";

interface MeasurementValuesProps {
  entries: MeasurementEntry[];
  unit: string;
  /** Highlight values that differ from a previous version. */
  previous?: MeasurementEntry[];
  className?: string;
  dense?: boolean;
}

/** A tailor's-register style grid of label/value cells. */
export function MeasurementValues({ entries, unit, previous, className, dense }: MeasurementValuesProps) {
  if (entries.length === 0) {
    return <p className="text-[13px] text-muted-foreground">No values recorded.</p>;
  }
  const unitShort = UNIT_LABELS[(unit as MeasurementUnit) ?? "in"]?.short ?? unit;
  const prev = previous ? new Map(previous.map((e) => [e.key, e.value])) : null;

  return (
    // Ruled cells (border-l/t on the grid, border-r/b on each cell) so a short
    // last row ends cleanly instead of leaving a filled gap.
    <dl
      className={cn(
        "grid grid-cols-2 border-t border-l sm:grid-cols-3",
        dense ? "md:grid-cols-4 xl:grid-cols-5" : "md:grid-cols-4",
        className,
      )}
    >
      {entries.map((e) => {
        const before = prev?.get(e.key);
        const changed = prev ? before === undefined || before !== e.value : false;
        return (
          <div key={e.key} className="flex min-w-0 flex-col gap-0.5 border-r border-b bg-card px-3 py-2">
            <dt className="truncate text-[11px] text-muted-foreground" title={e.label}>
              {e.label}
            </dt>
            <dd className="num flex items-baseline gap-1">
              <span className="text-[15px] font-semibold text-foreground">{formatMeasurement(e.value)}</span>
              <span className="text-[11px] text-muted-foreground">{unitShort}</span>
              {changed && before !== undefined ? (
                <span className="ml-auto text-[11px] text-muted-foreground line-through" title="Previous version">
                  {formatMeasurement(before)}
                </span>
              ) : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
