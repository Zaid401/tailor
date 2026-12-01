"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormActions, FormField, FormSection } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SearchResponse } from "@/app/api/search/route";
import { createCustomer, updateCustomer, type DuplicateCustomer } from "@/lib/actions/customers";
import { customerCode, formatPhone } from "@/lib/format";
import { normalizeIndianMobile } from "@/lib/phone";
import {
  customerSchema,
  emptyCustomerForm,
  type CustomerFormValues,
  type CustomerInput,
} from "@/lib/validations/customer";

interface CustomerFormProps {
  mode: "create" | "edit";
  customerId?: string;
  defaultValues?: Partial<CustomerFormValues>;
  /** Where "Cancel" goes. */
  cancelHref: string;
}

export function CustomerForm({ mode, customerId, defaultValues, cancelHref }: CustomerFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [duplicate, setDuplicate] = useState<DuplicateCustomer | null>(null);
  const [checkingPhone, setCheckingPhone] = useState(false);

  const form = useForm<CustomerFormValues, unknown, CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: { ...emptyCustomerForm, ...defaultValues },
    mode: "onTouched",
  });
  const { errors } = form.formState;

  /** Warn as soon as the mobile number is typed, before the form is submitted. */
  async function checkPhone(raw: string) {
    const phone = normalizeIndianMobile(raw);
    if (!phone) {
      setDuplicate(null);
      return;
    }
    setCheckingPhone(true);
    try {
      const res = await fetch(`/api/search?scope=customers&q=${phone}`);
      if (!res.ok) return;
      const data = (await res.json()) as SearchResponse;
      const match = data.customers.find((c) => c.phone === phone && c.id !== customerId);
      setDuplicate(
        match ? { id: match.id, full_name: match.full_name, phone: match.phone, customer_number: match.customer_number } : null,
      );
    } finally {
      setCheckingPhone(false);
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      // The server re-validates the raw values; we send what the user typed.
      const raw = form.getValues();
      const result = mode === "create" ? await createCustomer(raw) : await updateCustomer(customerId!, raw);

      if (!result.ok) {
        if ("duplicate" in result) setDuplicate(result.duplicate);
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof CustomerFormValues, { message });
        }
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Saved", {
        description: mode === "create" ? `${values.fullName} is ready for measurements.` : undefined,
      });
      router.push(`/customers/${result.data.id}`);
      router.refresh();
    });
  });

  const phoneField = form.register("phone", {
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => void checkPhone(e.target.value),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-lg border bg-card">
      {duplicate ? (
        <div className="flex flex-col gap-3 border-b border-warning/30 bg-warning/8 px-5 py-3.5 sm:flex-row sm:items-center">
          <Info className="hidden size-4 shrink-0 text-[#8a6212] sm:block" />
          <div className="min-w-0 flex-1 text-[13px]">
            <p className="font-medium text-foreground">This mobile number is already registered</p>
            <p className="text-muted-foreground">
              {duplicate.full_name} · <span className="num">{customerCode(duplicate.customer_number)}</span> ·{" "}
              <span className="num">{formatPhone(duplicate.phone)}</span>
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="bg-card">
            <Link href={`/customers/${duplicate.id}`}>
              Open existing profile <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : null}

      <FormSection title="Customer" description="Name and mobile number are required. The mobile number is how you'll find them next time.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" htmlFor="fullName" required error={errors.fullName?.message} className="sm:col-span-2">
            <Input
              id="fullName"
              autoComplete="off"
              autoFocus={mode === "create"}
              placeholder="e.g. Praveen Sharma"
              aria-invalid={Boolean(errors.fullName)}
              {...form.register("fullName")}
            />
          </FormField>
          <FormField label="Mobile number" htmlFor="phone" required error={errors.phone?.message} hint="10-digit Indian mobile number">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">+91</span>
              <Input
                id="phone"
                inputMode="tel"
                autoComplete="off"
                placeholder="98765 43210"
                className="num pl-10"
                aria-invalid={Boolean(errors.phone)}
                {...phoneField}
              />
              {checkingPhone ? (
                <Loader2 className="absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : null}
            </div>
          </FormField>
          <FormField label="Alternate number" htmlFor="alternatePhone" optional error={errors.alternatePhone?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">+91</span>
              <Input
                id="alternatePhone"
                inputMode="tel"
                autoComplete="off"
                className="num pl-10"
                aria-invalid={Boolean(errors.alternatePhone)}
                {...form.register("alternatePhone")}
              />
            </div>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Address" description="Used for delivery and printed on measurement slips.">
        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <FormField label="Address" htmlFor="address" optional error={errors.address?.message}>
            <Textarea id="address" rows={2} className="min-h-16 resize-y" {...form.register("address")} />
          </FormField>
          <FormField label="City" htmlFor="city" optional error={errors.city?.message}>
            <Input id="city" autoComplete="address-level2" {...form.register("city")} />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Notes" description="Preferences, posture notes, fabric likes — anything worth remembering.">
        <FormField label="Notes" htmlFor="notes" optional error={errors.notes?.message}>
          <Textarea id="notes" rows={3} className="resize-y" {...form.register("notes")} />
        </FormField>
      </FormSection>

      <FormActions>
        <Button asChild variant="ghost">
          <Link href={cancelHref}>Cancel</Link>
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {mode === "create" ? "Save customer" : "Save changes"}
        </Button>
      </FormActions>
    </form>
  );
}
