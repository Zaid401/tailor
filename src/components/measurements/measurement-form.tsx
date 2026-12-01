"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Copy, History, Info, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { FormActions, FormField, FormSection } from "@/components/common/form-field";
import { Tag } from "@/components/common/status-badge";
import { CustomerPicker, type PickedCustomer } from "@/components/customers/customer-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createMeasurement, updateMeasurement } from "@/lib/actions/measurements";
import { formatDate } from "@/lib/format";
import {
  FIELD_GROUP_LABELS,
  formatMeasurement,
  GARMENT_OPTIONS,
  GARMENTS,
  garmentLabel,
  UNIT_LABELS,
  type FieldGroup,
  type GarmentType,
  type MeasurementEntry,
  type MeasurementUnit,
} from "@/lib/garments";
import { cn } from "@/lib/utils";
import { measurementSchema, type MeasurementFormValues, type MeasurementInput } from "@/lib/validations/measurement";

export interface MeasurementRecordLite {
  id: string;
  garment_type: GarmentType;
  custom_garment_name: string | null;
  garment_key: string;
  version_number: number;
  created_at: string;
  measurement_unit: MeasurementUnit;
  entries: MeasurementEntry[];
  notes: string | null;
  is_latest: boolean;
}

interface MeasurementFormProps {
  mode: "create" | "edit";
  customer: PickedCustomer | null;
  /** The selected customer's existing records (for copy and previous-value hints). */
  records: MeasurementRecordLite[];
  defaultUnit: MeasurementUnit;
  initialGarment?: GarmentType;
  initialCustomName?: string;
  /** Prefill from an older record ("copy previous measurements"). */
  copyFrom?: MeasurementRecordLite;
  /** Edit mode: the record being corrected. */
  record?: MeasurementRecordLite;
}

const CUSTOM_SUGGESTIONS = ["Length", "Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Neck", "Armhole", "Bottom"];

type Entry = { key: string; label: string; value: string };

function keyFor(type: GarmentType, customName: string) {
  return `${type}:${type === "custom" ? customName.trim().toLowerCase() : ""}`;
}

function blankEntries(type: GarmentType): Entry[] {
  if (type === "custom") return [{ key: "", label: "", value: "" }];
  return GARMENTS[type].fields.map((f) => ({ key: f.key, label: f.label, value: "" }));
}

/** Lay a stored record's values onto the form fields of `type`. */
function entriesFrom(type: GarmentType, source: MeasurementEntry[]): Entry[] {
  if (type === "custom") {
    return source.length ? source.map((e) => ({ key: e.key, label: e.label, value: formatMeasurement(e.value) })) : blankEntries("custom");
  }
  const byKey = new Map(source.map((e) => [e.key, e.value]));
  return GARMENTS[type].fields.map((f) => ({
    key: f.key,
    label: f.label,
    value: byKey.has(f.key) ? formatMeasurement(byKey.get(f.key)!) : "",
  }));
}

/** Enter moves to the next measurement box, like tabbing through a register. */
function focusNextOnEnter(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>("[data-measure-input]"));
  const i = inputs.indexOf(e.currentTarget);
  const next = inputs[i + 1] ?? document.querySelector<HTMLTextAreaElement>("#notes");
  next?.focus();
  if (next instanceof HTMLInputElement) next.select();
}

export function MeasurementForm({
  mode,
  customer,
  records,
  defaultUnit,
  initialGarment,
  initialCustomName,
  copyFrom,
  record,
}: MeasurementFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [copiedFrom, setCopiedFrom] = useState<MeasurementRecordLite | null>(copyFrom ?? null);

  const startGarment: GarmentType | "" = record?.garment_type ?? copyFrom?.garment_type ?? initialGarment ?? "";
  const startCustomName = record?.custom_garment_name ?? copyFrom?.custom_garment_name ?? initialCustomName ?? "";
  const source = record ?? copyFrom;

  const form = useForm<MeasurementFormValues, unknown, MeasurementInput>({
    resolver: zodResolver(measurementSchema),
    defaultValues: {
      customerId: customer?.id ?? "",
      garmentType: (startGarment || undefined) as GarmentType,
      customGarmentName: startCustomName,
      unit: source?.measurement_unit ?? defaultUnit,
      entries: startGarment ? (source ? entriesFrom(startGarment, source.entries) : blankEntries(startGarment)) : [],
      notes: source?.notes ?? "",
    },
  });
  const { errors } = form.formState;
  const { fields, append, remove, replace } = useFieldArray({ control: form.control, name: "entries" });

  const garmentType = useWatch({ control: form.control, name: "garmentType" }) as GarmentType | undefined;
  const customName = useWatch({ control: form.control, name: "customGarmentName" }) ?? "";
  const unit = useWatch({ control: form.control, name: "unit" }) as MeasurementUnit;

  // Latest record per garment for this customer.
  const latestByKey = useMemo(() => {
    const map = new Map<string, MeasurementRecordLite>();
    for (const r of records) if (r.is_latest) map.set(r.garment_key, r);
    return map;
  }, [records]);

  const currentKey = garmentType ? keyFor(garmentType, customName) : "";
  const sameGarmentLatest = currentKey ? latestByKey.get(currentKey) : undefined;

  // Best record to copy from: same garment, otherwise the newest of the same family (e.g. Shirt → Formal Shirt).
  const copyCandidate = useMemo(() => {
    if (!garmentType) return undefined;
    if (sameGarmentLatest) return sameGarmentLatest;
    if (garmentType === "custom") return undefined;
    const family = GARMENTS[garmentType].family;
    return [...latestByKey.values()]
      .filter((r) => r.garment_type !== "custom" && GARMENTS[r.garment_type].family === family)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  }, [garmentType, sameGarmentLatest, latestByKey]);

  const previousValues = useMemo(
    () => new Map((mode === "edit" ? [] : (sameGarmentLatest?.entries ?? [])).map((e) => [e.key, e.value])),
    [sameGarmentLatest, mode],
  );

  const nextVersion = mode === "edit" ? record!.version_number : (sameGarmentLatest?.version_number ?? 0) + 1;

  const customNames = useMemo(
    () => [...latestByKey.values()].filter((r) => r.garment_type === "custom" && r.custom_garment_name).map((r) => r.custom_garment_name!),
    [latestByKey],
  );

  function chooseGarment(type: GarmentType) {
    if (mode === "edit" || type === garmentType) return;
    // Keep values already typed for fields the new garment shares (e.g. Shirt → Formal Shirt).
    const typed = form.getValues("entries").filter((e) => e.value !== "");
    form.setValue("garmentType", type, { shouldValidate: form.formState.isSubmitted });
    if (type !== "custom") form.setValue("customGarmentName", "");
    replace(
      type === "custom"
        ? blankEntries("custom")
        : entriesFrom(
            type,
            typed.filter((e) => e.key).map((e) => ({ key: e.key, label: e.label, value: Number(e.value) })),
          ),
    );
    setCopiedFrom(null);
  }

  function copyPrevious(r: MeasurementRecordLite) {
    if (!garmentType) return;
    replace(entriesFrom(garmentType, r.entries));
    form.setValue("unit", r.measurement_unit);
    if (!form.getValues("notes")) form.setValue("notes", r.notes ?? "");
    setCopiedFrom(r);
    toast.success(`Copied ${garmentLabel(r.garment_type, r.custom_garment_name)} v${r.version_number}`, {
      description: "The original record is unchanged. Adjust what's different and save.",
    });
  }

  function changeCustomer(c: PickedCustomer) {
    const sp = new URLSearchParams({ customer: c.id });
    if (garmentType) sp.set("garment", garmentType);
    if (garmentType === "custom" && customName) sp.set("name", customName);
    router.replace(`/measurements/new?${sp}`, { scroll: false });
  }

  const onSubmit = form.handleSubmit(() => {
    startTransition(async () => {
      const raw = form.getValues();
      const result =
        mode === "edit"
          ? await updateMeasurement({ id: record!.id, unit: raw.unit, entries: raw.entries, notes: raw.notes ?? "" })
          : await createMeasurement(raw);

      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof MeasurementFormValues, { message });
        }
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Saved");
      router.push(`/measurements/${result.data.id}`);
      router.refresh();
    });
  });

  // Group standard-garment fields for a register-like layout.
  const grouped = useMemo(() => {
    if (!garmentType || garmentType === "custom") return null;
    const groups = new Map<FieldGroup, { index: number; key: string; label: string }[]>();
    const config = new Map(GARMENTS[garmentType].fields.map((f) => [f.key, f.group]));
    fields.forEach((f, index) => {
      const g = config.get(f.key) ?? "body";
      const list = groups.get(g) ?? [];
      list.push({ index, key: f.key, label: f.label });
      groups.set(g, list);
    });
    return [...groups.entries()];
  }, [fields, garmentType]);

  const entriesError = (errors.entries as { message?: string } | undefined)?.message ?? errors.entries?.root?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-lg border bg-card">
      {/* 1 — Customer */}
      <FormSection title="1. Customer" description={mode === "edit" ? "Fixed for this record." : "Search by mobile number for the quickest match."}>
        {mode === "edit" || (customer && copyFrom) ? (
          <div className="flex h-9 items-center gap-2 rounded-md border bg-subtle px-3 text-[13px]">
            <span className="font-medium">{customer?.full_name}</span>
            <span className="num text-muted-foreground">{customer?.phone}</span>
          </div>
        ) : (
          <FormField label="Customer" htmlFor="customer" required error={errors.customerId?.message ? "Choose a customer" : undefined}>
            <CustomerPicker
              id="customer"
              value={customer}
              onChange={changeCustomer}
              invalid={Boolean(errors.customerId)}
              newCustomerHref="/customers/new"
            />
          </FormField>
        )}
      </FormSection>

      {/* 2 — Garment */}
      <FormSection
        title="2. Garment"
        description={mode === "edit" ? "Fixed for this record." : "Each garment keeps its own measurement history."}
      >
        <div role="radiogroup" aria-label="Garment type" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-5">
          {GARMENT_OPTIONS.map((g) => {
            const selected = garmentType === g.value;
            const latest = g.value === "custom" ? undefined : latestByKey.get(keyFor(g.value, ""));
            const disabled = mode === "edit" && !selected;
            return (
              <button
                key={g.value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => chooseGarment(g.value)}
                className={cn(
                  "flex h-14 flex-col items-start justify-center rounded-md border px-3 text-left transition-colors",
                  selected
                    ? "border-primary bg-accent ring-1 ring-primary"
                    : "bg-card hover:border-input hover:bg-subtle",
                  disabled && "cursor-not-allowed opacity-40 hover:bg-card",
                )}
              >
                <span className={cn("text-[13px] font-medium", selected ? "text-primary" : "text-foreground")}>{g.label}</span>
                <span className="num text-[11px] text-muted-foreground">
                  {latest ? `v${latest.version_number} · ${formatDate(latest.created_at)}` : g.value === "custom" ? "Your own fields" : "Not measured"}
                </span>
              </button>
            );
          })}
        </div>
        {errors.garmentType ? <p className="mt-2 text-xs text-destructive">Choose a garment type</p> : null}

        {garmentType === "custom" ? (
          <div className="mt-4 max-w-sm">
            <FormField label="Garment name" htmlFor="customGarmentName" required error={errors.customGarmentName?.message}>
              <Input
                id="customGarmentName"
                placeholder="e.g. Pathani Suit, Bandhgala, Nehru Jacket"
                disabled={mode === "edit"}
                {...form.register("customGarmentName")}
              />
            </FormField>
            {customNames.length > 0 && mode === "create" ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Previously:</span>
                {customNames.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => form.setValue("customGarmentName", n)}
                    className="rounded border bg-subtle px-1.5 py-0.5 text-xs hover:bg-muted"
                  >
                    {n}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </FormSection>

      {/* 3 — Measurements */}
      <FormSection
        title="3. Measurements"
        description="Leave anything you didn't measure blank. Decimals like 38.5 are fine. Press Enter to jump to the next box."
      >
        {!garmentType ? (
          <p className="rounded-md border border-dashed px-4 py-8 text-center text-[13px] text-muted-foreground">
            Choose a garment to see its measurement fields.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-md border bg-subtle p-0.5" role="radiogroup" aria-label="Unit">
                {(["in", "cm"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    role="radio"
                    aria-checked={unit === u}
                    onClick={() => form.setValue("unit", u)}
                    className={cn(
                      "h-6.5 rounded px-2.5 text-xs font-medium transition-colors",
                      unit === u ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {UNIT_LABELS[u].long}
                  </button>
                ))}
              </div>

              {mode === "create" && copyCandidate ? (
                <Button type="button" variant="outline" size="sm" onClick={() => copyPrevious(copyCandidate)} className="ml-auto">
                  <Copy />
                  Copy from {garmentLabel(copyCandidate.garment_type, copyCandidate.custom_garment_name)} v{copyCandidate.version_number}
                  <span className="num font-normal text-muted-foreground">· {formatDate(copyCandidate.created_at)}</span>
                </Button>
              ) : null}
            </div>

            {copiedFrom && mode === "create" ? (
              <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-accent px-3 py-2 text-[13px]">
                <History className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <p>
                  Prefilled from <strong className="font-medium">{garmentLabel(copiedFrom.garment_type, copiedFrom.custom_garment_name)} v{copiedFrom.version_number}</strong>{" "}
                  <span className="num text-muted-foreground">({formatDate(copiedFrom.created_at)})</span>. That record stays
                  unchanged — this will be saved as <strong className="font-medium">version {nextVersion}</strong>.
                </p>
              </div>
            ) : null}

            {grouped ? (
              grouped.map(([group, items]) => (
                <fieldset key={group}>
                  <legend className="mb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    {FIELD_GROUP_LABELS[group]}
                  </legend>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
                    {items.map(({ index, key, label }) => {
                      const err = errors.entries?.[index]?.value?.message;
                      const prev = previousValues.get(key);
                      return (
                        <div key={key} className="min-w-0">
                          <label htmlFor={`m-${key}`} className="mb-1 block truncate text-xs text-foreground">
                            {label}
                          </label>
                          <div className="relative">
                            <Input
                              id={`m-${key}`}
                              data-measure-input
                              inputMode="decimal"
                              autoComplete="off"
                              placeholder={prev !== undefined ? formatMeasurement(prev) : ""}
                              aria-invalid={Boolean(err)}
                              onKeyDown={focusNextOnEnter}
                              className="num h-9 pr-9 text-[15px] font-medium placeholder:font-normal placeholder:text-muted-foreground/60"
                              {...form.register(`entries.${index}.value`)}
                            />
                            <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                              {UNIT_LABELS[unit]?.short}
                            </span>
                          </div>
                          {err ? <p className="mt-1 text-[11px] text-destructive">{err}</p> : null}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              ))
            ) : (
              <div className="space-y-2">
                <div className="hidden grid-cols-[1fr_140px_32px] gap-2 text-xs text-muted-foreground sm:grid">
                  <span>Measurement name</span>
                  <span>Value</span>
                </div>
                {fields.map((f, index) => {
                  const labelErr = errors.entries?.[index]?.label?.message;
                  const valueErr = errors.entries?.[index]?.value?.message;
                  return (
                    <div key={f.id} className="grid grid-cols-[1fr_110px_32px] items-start gap-2 sm:grid-cols-[1fr_140px_32px]">
                      <div>
                        <Input
                          placeholder="e.g. Chest"
                          aria-label={`Measurement ${index + 1} name`}
                          aria-invalid={Boolean(labelErr)}
                          {...form.register(`entries.${index}.label`)}
                        />
                        {labelErr ? <p className="mt-1 text-[11px] text-destructive">{labelErr}</p> : null}
                      </div>
                      <div>
                        <div className="relative">
                          <Input
                            data-measure-input
                            inputMode="decimal"
                            autoComplete="off"
                            aria-label={`Measurement ${index + 1} value`}
                            aria-invalid={Boolean(valueErr)}
                            onKeyDown={focusNextOnEnter}
                            className="num pr-9 font-medium"
                            {...form.register(`entries.${index}.value`)}
                          />
                          <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                            {UNIT_LABELS[unit]?.short}
                          </span>
                        </div>
                        {valueErr ? <p className="mt-1 text-[11px] text-destructive">{valueErr}</p> : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove field"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                      >
                        <X />
                      </Button>
                    </div>
                  );
                })}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ key: "", label: "", value: "" })}>
                    <Plus /> Add field
                  </Button>
                  <span className="ml-1 text-xs text-muted-foreground">Quick add:</span>
                  {CUSTOM_SUGGESTIONS.filter(
                    (s) => !form.getValues("entries").some((e: Entry) => e.label.toLowerCase() === s.toLowerCase()),
                  ).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        const entries = form.getValues("entries");
                        const emptyIdx = entries.findIndex((e: Entry) => !e.label && !e.value);
                        if (emptyIdx >= 0) form.setValue(`entries.${emptyIdx}.label`, s);
                        else append({ key: "", label: s, value: "" });
                      }}
                      className="rounded border bg-subtle px-1.5 py-0.5 text-xs text-foreground hover:bg-muted"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {entriesError ? (
              <p className="flex items-center gap-1.5 text-xs text-destructive" role="alert">
                <AlertCircle className="size-3.5" /> {entriesError}
              </p>
            ) : null}
          </div>
        )}
      </FormSection>

      {/* 4 — Notes */}
      <FormSection title="4. Tailoring notes" description="Fit preferences, posture, style details.">
        <FormField label="Notes" htmlFor="notes" optional error={errors.notes?.message}>
          <Textarea
            id="notes"
            rows={3}
            placeholder="e.g. Prefers slim fit, right shoulder slightly low, no back darts"
            className="resize-y"
            {...form.register("notes")}
          />
        </FormField>
      </FormSection>

      {mode === "edit" ? (
        <div className="flex items-start gap-2 border-t bg-warning/6 px-5 py-3 text-[13px]">
          <Info className="mt-0.5 size-3.5 shrink-0 text-[#8a6212]" />
          <p className="text-muted-foreground">
            You are correcting <strong className="font-medium text-foreground">version {record?.version_number}</strong>. The values
            it had before are saved to its change log. If the customer&apos;s body has changed, record a{" "}
            <Link href={`/measurements/new?from=${record?.id}`} className="font-medium text-primary hover:underline">
              new version
            </Link>{" "}
            instead.
          </p>
        </div>
      ) : null}

      <FormActions>
        {garmentType && mode === "create" ? (
          <p className="mr-auto hidden text-xs text-muted-foreground sm:block">
            Will be saved as <Tag>v{nextVersion}</Tag>
            {nextVersion > 1 ? " — earlier versions stay in the history" : ""}
          </p>
        ) : null}
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || (mode === "create" && !customer)}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {mode === "edit" ? "Save correction" : "Save measurements"}
        </Button>
      </FormActions>
    </form>
  );
}
