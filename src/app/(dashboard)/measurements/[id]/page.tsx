import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Copy, Download, History, Pencil, Printer } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { DetailList, Panel } from "@/components/common/panel";
import { OrderStatusBadge, Tag } from "@/components/common/status-badge";
import { MeasurementValues } from "@/components/measurements/measurement-values";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { auditLogsFor, getMeasurement, measurementVersions } from "@/lib/data/measurements";
import { ordersUsingMeasurement } from "@/lib/data/orders";
import { customerCode, formatDate, formatDateTime, formatPhone, orderCode } from "@/lib/format";
import { formatMeasurement, garmentLabel, parseMeasurementEntries, UNIT_LABELS, type MeasurementUnit } from "@/lib/garments";
import { isUuid } from "@/lib/ids";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Measurement record" };

interface Change {
  label: string;
  from: string;
  to: string;
}

function diffEntries(before: unknown, after: unknown): Change[] {
  const a = new Map(parseMeasurementEntries(before).map((e) => [e.key, e]));
  const b = new Map(parseMeasurementEntries(after).map((e) => [e.key, e]));
  const changes: Change[] = [];
  for (const [key, e] of b) {
    const prev = a.get(key);
    if (!prev) changes.push({ label: e.label, from: "—", to: formatMeasurement(e.value) });
    else if (prev.value !== e.value) changes.push({ label: e.label, from: formatMeasurement(prev.value), to: formatMeasurement(e.value) });
  }
  for (const [key, e] of a) {
    if (!b.has(key)) changes.push({ label: e.label, from: formatMeasurement(e.value), to: "—" });
  }
  return changes;
}

export default async function MeasurementDetailPage({ params }: PageProps<"/measurements/[id]">) {
  await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const record = await getMeasurement(id);
  if (!record) notFound();

  const [versions, logs, orders] = await Promise.all([
    measurementVersions(record.customer_id!, record.garment_key!),
    auditLogsFor(id),
    ordersUsingMeasurement(id),
  ]);

  const entries = parseMeasurementEntries(record.measurements);
  const label = garmentLabel(record.garment_type ?? "", record.custom_garment_name);
  const latest = versions[0];
  const previous = versions.find((v) => (v.version_number ?? 0) < (record.version_number ?? 0));
  const unit = (record.measurement_unit ?? "in") as MeasurementUnit;

  return (
    <>
      <PageHeader
        back={{ href: `/customers/${record.customer_id}`, label: record.customer_name ?? "Customer" }}
        title={
          <span className="flex items-center gap-2.5">
            {label}
            <Tag tone={record.is_latest ? "accent" : "neutral"} className="text-xs">
              v{record.version_number} · {record.is_latest ? "Latest" : "Previous"}
            </Tag>
          </span>
        }
        meta={
          <>
            <Link href={`/customers/${record.customer_id}`} className="font-medium text-foreground hover:underline">
              {record.customer_name}
            </Link>
            <span className="num">{formatPhone(record.customer_phone)}</span>
            <span className="num">Measured {formatDate(record.created_at)}</span>
            <span>{UNIT_LABELS[unit]?.long}</span>
          </>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/print/measurements/${id}`} target="_blank" rel="noopener">
                <Printer /> Print
              </Link>
            </Button>
            <Button asChild variant="outline">
              <a href={`/api/measurements/${id}/pdf`} download>
                <Download /> PDF
              </a>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/measurements/${id}/edit`}>
                <Pencil /> Correct
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/measurements/new?from=${id}`}>
                <Copy /> New version from this
              </Link>
            </Button>
          </>
        }
      />

      {!record.is_latest && latest ? (
        <div className="mb-5 flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning/6 px-4 py-3 text-[13px] sm:flex-row sm:items-center">
          <History className="hidden size-4 shrink-0 text-[#8a6212] sm:block" />
          <p className="flex-1">
            You are viewing an older version. The latest is{" "}
            <strong className="font-medium">v{latest.version_number}</strong>, measured{" "}
            <span className="num">{formatDate(latest.created_at)}</span>.
          </p>
          <Button asChild size="sm" variant="outline" className="bg-card">
            <Link href={`/measurements/${latest.id}`}>
              View latest <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <Panel
            title="Measurements"
            description={previous ? `Struck-through figures show v${previous.version_number} where it differed` : undefined}
          >
            <MeasurementValues
              entries={entries}
              unit={unit}
              previous={previous ? parseMeasurementEntries(previous.measurements) : undefined}
            />
          </Panel>

          <Panel title="Tailoring notes">
            <p className={cn("text-[13px] whitespace-pre-line", !record.notes && "text-muted-foreground")}>
              {record.notes || "No notes for this record."}
            </p>
          </Panel>

          <Panel title="Change log" description="Corrections made to this record after it was saved" flush>
            {logs.length === 0 ? (
              <p className="px-4 py-4 text-[13px] text-muted-foreground">This record has not been corrected since it was saved.</p>
            ) : (
              <ol className="divide-y">
                {logs.map((log) => {
                  const changes = diffEntries(log.previous_measurements, log.updated_measurements);
                  const notesChanged = (log.previous_notes ?? "") !== (log.updated_notes ?? "");
                  const unitChanged = log.previous_unit !== log.updated_unit;
                  return (
                    <li key={log.id} className="px-4 py-3">
                      <p className="num text-xs text-muted-foreground">{formatDateTime(log.changed_at)}</p>
                      <ul className="mt-1.5 space-y-1 text-[13px]">
                        {changes.map((c) => (
                          <li key={c.label} className="flex items-center gap-2">
                            <span className="w-36 shrink-0 truncate text-muted-foreground">{c.label}</span>
                            <span className="num text-muted-foreground line-through">{c.from}</span>
                            <ArrowRight className="size-3 text-muted-foreground" />
                            <span className="num font-medium">{c.to}</span>
                          </li>
                        ))}
                        {unitChanged ? (
                          <li className="text-muted-foreground">
                            Unit changed from {log.previous_unit} to {log.updated_unit}
                          </li>
                        ) : null}
                        {notesChanged ? (
                          <li className="text-muted-foreground">
                            Notes changed{log.previous_notes ? <> (was: “{log.previous_notes}”)</> : null}
                          </li>
                        ) : null}
                      </ul>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </div>

        <aside className="space-y-5">
          <Panel title="Version history" description={`${versions.length} version${versions.length === 1 ? "" : "s"} of ${label}`} flush>
            <ol className="divide-y">
              {versions.map((v) => {
                const current = v.id === id;
                return (
                  <li key={v.id}>
                    <Link
                      href={`/measurements/${v.id}`}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-subtle",
                        current && "bg-accent hover:bg-accent",
                      )}
                    >
                      <Tag tone={v.is_latest ? "accent" : "neutral"}>v{v.version_number}</Tag>
                      <span className="num flex-1 text-muted-foreground">{formatDate(v.created_at)}</span>
                      {v.is_latest ? <span className="text-[11px] font-medium text-primary">Latest</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <Panel title="Customer" flush>
            <DetailList
              items={[
                {
                  label: "Name",
                  value: (
                    <Link href={`/customers/${record.customer_id}`} className="font-medium hover:underline">
                      {record.customer_name}
                    </Link>
                  ),
                },
                { label: "ID", value: <span className="num">{customerCode(record.customer_number)}</span> },
                { label: "Mobile", value: <span className="num">{formatPhone(record.customer_phone)}</span> },
              ]}
            />
          </Panel>

          <Panel title="Used in orders" flush>
            {orders.length === 0 ? (
              <EmptyState compact title="Not used in any order" description="Pick this record when creating an order." />
            ) : (
              <ul className="divide-y">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/orders/${o.id}`} className="flex items-center gap-3 px-4 py-2.5 text-[13px] hover:bg-subtle">
                      <span className="num font-medium">{orderCode(o.order_number)}</span>
                      <span className="num flex-1 text-muted-foreground">{formatDate(o.order_date)}</span>
                      <OrderStatusBadge status={o.order_status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </aside>
      </div>
    </>
  );
}
