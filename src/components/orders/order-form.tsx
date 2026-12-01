"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Loader2, Ruler } from "lucide-react";
import { toast } from "sonner";

import { FormActions, FormField, FormSection } from "@/components/common/form-field";
import { CustomerPicker, type PickedCustomer } from "@/components/customers/customer-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { listCustomerMeasurementOptions } from "@/lib/actions/measurements";
import { createOrder, updateOrder } from "@/lib/actions/orders";
import { ORDER_STATUS_META } from "@/components/common/status-badge";
import { addDaysISO, formatCurrency, formatDate } from "@/lib/format";
import { compatibleGarmentTypes, GARMENT_OPTIONS, garmentLabel, type GarmentType } from "@/lib/garments";
import { cn } from "@/lib/utils";
import {
  ORDER_STATUSES,
  orderCreateSchema,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type OrderCreateFormValues,
  type OrderCreateInput,
} from "@/lib/validations/order";

export interface MeasurementOption {
  id: string;
  garment_type: string | null;
  custom_garment_name: string | null;
  version_number: number | null;
  created_at: string | null;
  is_latest: boolean | null;
}

interface OrderFormProps {
  mode: "create" | "edit";
  orderId?: string;
  customer: PickedCustomer | null;
  measurementOptions: MeasurementOption[];
  defaults: OrderCreateFormValues;
  /** Edit mode: amount already received, used for the live balance. */
  paidAmount?: number;
}

const NO_MEASUREMENT = "__none__";

export function OrderForm({ mode, orderId, customer: initialCustomer, measurementOptions, defaults, paidAmount = 0 }: OrderFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [customer, setCustomer] = useState<PickedCustomer | null>(initialCustomer);
  const [options, setOptions] = useState<MeasurementOption[]>(measurementOptions);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // Same field rules for both modes in the browser; the server re-validates with the
  // create or update schema. In edit mode the (hidden) advance fields stay empty.
  const form = useForm<OrderCreateFormValues, unknown, OrderCreateInput>({
    resolver: zodResolver(orderCreateSchema),
    defaultValues: defaults,
    mode: "onTouched",
  });
  const { errors } = form.formState;

  const garmentType = useWatch({ control: form.control, name: "garmentType" }) as GarmentType | undefined;
  const customName = useWatch({ control: form.control, name: "customGarmentName" }) ?? "";
  const measurementId = useWatch({ control: form.control, name: "measurementRecordId" });
  const total = Number(useWatch({ control: form.control, name: "totalAmount" }) || 0);
  const advance = Number(useWatch({ control: form.control, name: "advanceAmount" }) || 0);
  const orderDate = useWatch({ control: form.control, name: "orderDate" });

  // Only measurements that fit the garment (Shirt ↔ Formal/Casual Shirt, Trouser ↔ Jeans …).
  const compatible = useMemo(() => {
    if (!garmentType) return [];
    const types = new Set<string>(compatibleGarmentTypes(garmentType));
    return options.filter((o) => {
      if (!types.has(o.garment_type ?? "")) return false;
      if (garmentType === "custom" && customName.trim()) {
        return (o.custom_garment_name ?? "").toLowerCase() === customName.trim().toLowerCase();
      }
      return true;
    });
  }, [options, garmentType, customName]);

  // Pre-select the latest compatible measurement when the garment changes.
  useEffect(() => {
    if (mode === "edit" && form.getFieldState("garmentType").isDirty === false) return;
    const current = form.getValues("measurementRecordId");
    if (current && compatible.some((o) => o.id === current)) return;
    const latest = compatible.find((o) => o.garment_type === garmentType && o.is_latest) ?? compatible.find((o) => o.is_latest);
    form.setValue("measurementRecordId", latest?.id ?? "");
  }, [compatible, garmentType, form, mode]);

  async function pickCustomer(c: PickedCustomer) {
    setCustomer(c);
    form.setValue("customerId", c.id, { shouldValidate: form.formState.isSubmitted });
    form.setValue("measurementRecordId", "");
    setLoadingOptions(true);
    try {
      setOptions(await listCustomerMeasurementOptions(c.id));
    } finally {
      setLoadingOptions(false);
    }
  }

  const onSubmit = form.handleSubmit(() => {
    startTransition(async () => {
      const raw = form.getValues();
      const result = mode === "create" ? await createOrder(raw) : await updateOrder({ ...raw, id: orderId! });
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof OrderCreateFormValues, { message });
        }
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Saved");
      router.push(`/orders/${result.data.id}`);
      router.refresh();
    });
  });

  const balance = Math.max(0, total - (mode === "create" ? advance : paidAmount));
  const selectedMeasurement = options.find((o) => o.id === measurementId);

  return (
    <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-lg border bg-card">
      <FormSection title="Customer" description={mode === "edit" ? "An order stays with the customer it was created for." : undefined}>
        {mode === "edit" ? (
          <div className="flex h-9 items-center gap-2 rounded-md border bg-subtle px-3 text-[13px]">
            <span className="font-medium">{customer?.full_name}</span>
            <span className="num text-muted-foreground">{customer?.phone}</span>
          </div>
        ) : (
          <FormField label="Customer" htmlFor="customer" required error={errors.customerId ? "Choose a customer" : undefined}>
            <CustomerPicker id="customer" value={customer} onChange={pickCustomer} invalid={Boolean(errors.customerId)} />
          </FormField>
        )}
      </FormSection>

      <FormSection title="Garment" description="Measurements are only referenced — creating or editing an order never changes them.">
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <FormField label="Garment type" htmlFor="garmentType" required error={errors.garmentType?.message}>
            <Controller
              control={form.control}
              name="garmentType"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger id="garmentType" className="w-full" aria-invalid={Boolean(errors.garmentType)}>
                    <SelectValue placeholder="Choose garment" />
                  </SelectTrigger>
                  <SelectContent>
                    {GARMENT_OPTIONS.map((g) => (
                      <SelectItem key={g.value} value={g.value}>
                        {g.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <FormField label="Quantity" htmlFor="quantity" required error={errors.quantity?.message}>
            <Input id="quantity" inputMode="numeric" className="num" {...form.register("quantity")} />
          </FormField>
          {garmentType === "custom" ? (
            <FormField label="Garment name" htmlFor="customGarmentName" required error={errors.customGarmentName?.message} className="sm:col-span-2">
              <Input id="customGarmentName" placeholder="e.g. Pathani Suit" {...form.register("customGarmentName")} />
            </FormField>
          ) : null}

          <FormField
            label="Measurement record"
            htmlFor="measurementRecordId"
            className="sm:col-span-2"
            error={errors.measurementRecordId?.message}
            hint={
              !customer
                ? "Choose a customer first."
                : !garmentType
                  ? "Choose a garment to see matching measurements."
                  : compatible.length === 0 && !loadingOptions
                    ? "No measurements for this garment yet — you can still create the order."
                    : "The latest matching version is selected automatically."
            }
          >
            <div className="flex gap-2">
              <Controller
                control={form.control}
                name="measurementRecordId"
                render={({ field }) => (
                  <Select
                    value={field.value || NO_MEASUREMENT}
                    onValueChange={(v) => field.onChange(v === NO_MEASUREMENT ? "" : v)}
                    disabled={!customer || !garmentType || loadingOptions}
                  >
                    <SelectTrigger id="measurementRecordId" className="w-full">
                      {loadingOptions ? <Loader2 className="animate-spin" /> : null}
                      <SelectValue placeholder="No measurement record" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_MEASUREMENT}>No measurement record</SelectItem>
                      {compatible.map((o) => (
                        <SelectItem key={o.id} value={o.id}>
                          {garmentLabel(o.garment_type ?? "", o.custom_garment_name)} · v{o.version_number} · {formatDate(o.created_at)}
                          {o.is_latest ? " (latest)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {selectedMeasurement ? (
                <Button asChild variant="outline" size="icon" aria-label="View measurement record">
                  <Link href={`/measurements/${selectedMeasurement.id}`} target="_blank" rel="noopener">
                    <ExternalLink />
                  </Link>
                </Button>
              ) : customer && garmentType && !loadingOptions && compatible.length === 0 ? (
                <Button asChild variant="outline" className="shrink-0">
                  <Link href={`/measurements/new?customer=${customer.id}&garment=${garmentType}`} target="_blank" rel="noopener">
                    <Ruler /> Measure
                  </Link>
                </Button>
              ) : null}
            </div>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Fabric & instructions">
        <div className="grid gap-4">
          <FormField label="Fabric description" htmlFor="fabricDescription" optional error={errors.fabricDescription?.message}>
            <Input
              id="fabricDescription"
              placeholder="e.g. Customer's own fabric — 2.25 m navy linen"
              {...form.register("fabricDescription")}
            />
          </FormField>
          <FormField label="Special instructions" htmlFor="specialInstructions" optional error={errors.specialInstructions?.message}>
            <Textarea
              id="specialInstructions"
              rows={3}
              placeholder="e.g. Spread collar, two chest pockets, side vents"
              className="resize-y"
              {...form.register("specialInstructions")}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Dates & status">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Order date" htmlFor="orderDate" required error={errors.orderDate?.message}>
            <Input id="orderDate" type="date" className="num" {...form.register("orderDate")} />
          </FormField>
          <FormField label="Expected delivery" htmlFor="deliveryDate" required error={errors.deliveryDate?.message}>
            <Input id="deliveryDate" type="date" className="num" min={orderDate} {...form.register("deliveryDate")} />
            <div className="flex gap-1">
              {[3, 7, 10, 14].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => form.setValue("deliveryDate", addDaysISO(orderDate || defaults.orderDate, d), { shouldValidate: true })}
                  className="num rounded border bg-subtle px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  +{d}d
                </button>
              ))}
            </div>
          </FormField>
          <FormField label="Status" htmlFor="orderStatus" required>
            <Controller
              control={form.control}
              name="orderStatus"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="orderStatus" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        <span className={cn("size-1.5 rounded-full", ORDER_STATUS_META[s].dot)} />
                        {ORDER_STATUS_META[s].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title="Payment"
        description={
          mode === "create"
            ? "An advance is recorded as the first payment. Add later payments from the order page."
            : "Record payments from the order page. The total cannot go below what has been paid."
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Total price" htmlFor="totalAmount" required error={errors.totalAmount?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
              <Input id="totalAmount" inputMode="decimal" className="num pl-6" {...form.register("totalAmount")} />
            </div>
          </FormField>
          {mode === "create" ? (
            <>
              <FormField label="Advance received" htmlFor="advanceAmount" optional error={errors.advanceAmount?.message}>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                  <Input id="advanceAmount" inputMode="decimal" className="num pl-6" placeholder="0" {...form.register("advanceAmount")} />
                </div>
              </FormField>
              <FormField label="Advance paid by" htmlFor="advanceMethod">
                <Controller
                  control={form.control}
                  name="advanceMethod"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={!advance}>
                      <SelectTrigger id="advanceMethod" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_METHODS.map((m) => (
                          <SelectItem key={m} value={m}>
                            {PAYMENT_METHOD_LABELS[m]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </>
          ) : (
            <div className="flex flex-col justify-end gap-1 text-[13px] sm:col-span-2">
              <span className="text-xs text-muted-foreground">Already received</span>
              <span className="num font-medium">{formatCurrency(paidAmount)}</span>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-md border bg-subtle px-3 py-2.5 text-[13px]">
          <span className="text-muted-foreground">Remaining balance</span>
          <span className="num text-base font-semibold">{formatCurrency(balance)}</span>
        </div>
      </FormSection>

      <FormActions>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {mode === "create" ? "Create order" : "Save changes"}
        </Button>
      </FormActions>
    </form>
  );
}
