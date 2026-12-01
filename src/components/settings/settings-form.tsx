"use client";

/* eslint-disable @next/next/no-img-element -- logo is served from Supabase Storage */
import { useRef, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { FormActions, FormField, FormSection } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { removeLogo, updateSettings, uploadLogo } from "@/lib/actions/settings";
import { cn } from "@/lib/utils";
import { settingsSchema, type SettingsFormValues } from "@/lib/validations/settings";
import type { z } from "zod";

interface SettingsFormProps {
  defaults: SettingsFormValues;
  logoUrl: string | null;
  email: string;
}

export function SettingsForm({ defaults, logoUrl: initialLogo, email }: SettingsFormProps) {
  const [pending, startTransition] = useTransition();
  const [logoPending, startLogoTransition] = useTransition();
  const [logoUrl, setLogoUrl] = useState(initialLogo);
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useForm<SettingsFormValues, unknown, z.output<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: defaults,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(() => {
    startTransition(async () => {
      const values = form.getValues();
      const result = await updateSettings(values);
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof SettingsFormValues, { message });
        }
        toast.error(result.error);
        return;
      }
      form.reset(values);
      toast.success("Settings saved", { description: "Printed slips will use the new details." });
    });
  });

  function onLogoChosen(file: File | undefined) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Logo must be a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo must be 2 MB or smaller.");
      return;
    }
    const data = new FormData();
    data.set("logo", file);
    startLogoTransition(async () => {
      const result = await uploadLogo(data);
      if (!result.ok) toast.error(result.error);
      else {
        setLogoUrl(result.data.url);
        toast.success("Logo updated");
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  function onRemoveLogo() {
    startLogoTransition(async () => {
      const result = await removeLogo();
      if (!result.ok) toast.error(result.error);
      else {
        setLogoUrl(null);
        toast.success("Logo removed");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-lg border bg-card">
      <FormSection title="Shop" description="Shown in the sidebar and at the top of every printed measurement slip.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Shop name" htmlFor="shopName" required error={errors.shopName?.message} className="sm:col-span-2">
            <Input id="shopName" {...form.register("shopName")} />
          </FormField>
          <FormField label="Owner name" htmlFor="ownerName" optional error={errors.ownerName?.message}>
            <Input id="ownerName" autoComplete="name" {...form.register("ownerName")} />
          </FormField>
          <FormField label="Shop phone" htmlFor="phone" optional error={errors.phone?.message}>
            <Input id="phone" inputMode="tel" className="num" placeholder="+91 98765 43210" {...form.register("phone")} />
          </FormField>
          <FormField label="Shop address" htmlFor="address" optional error={errors.address?.message} className="sm:col-span-2">
            <Textarea id="address" rows={3} className="resize-y" placeholder={"Shop no. 12, Main Bazaar\nJaipur, Rajasthan 302001"} {...form.register("address")} />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Logo" description="Optional. PNG or JPG prints best; up to 2 MB.">
        <div className="flex items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-subtle">
            {logoUrl ? (
              <img src={logoUrl} alt="Shop logo" className="size-full object-contain" />
            ) : (
              <ImageUp className="size-5 text-muted-foreground" strokeWidth={1.5} />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              id="logo"
              onChange={(e) => onLogoChosen(e.target.files?.[0])}
            />
            <Button type="button" variant="outline" disabled={logoPending} onClick={() => fileRef.current?.click()}>
              {logoPending ? <Loader2 className="animate-spin" /> : <ImageUp />}
              {logoUrl ? "Replace logo" : "Upload logo"}
            </Button>
            {logoUrl ? (
              <Button type="button" variant="ghost" disabled={logoPending} onClick={onRemoveLogo} className="text-muted-foreground">
                <Trash2 /> Remove
              </Button>
            ) : null}
          </div>
        </div>
      </FormSection>

      <FormSection title="Measurements" description="Unit pre-selected for new measurement records. Each record keeps its own unit.">
        <Controller
          control={form.control}
          name="defaultUnit"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Default measurement unit" className="grid max-w-md grid-cols-2 gap-2">
              {(
                [
                  ["in", "Inches", "Standard for Indian tailoring"],
                  ["cm", "Centimetres", "Metric"],
                ] as const
              ).map(([value, label, hint]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={field.value === value}
                  onClick={() => field.onChange(value)}
                  className={cn(
                    "rounded-md border px-3 py-2.5 text-left transition-colors",
                    field.value === value ? "border-primary bg-accent ring-1 ring-primary" : "hover:bg-subtle",
                  )}
                >
                  <span className={cn("block text-[13px] font-medium", field.value === value && "text-primary")}>{label}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </button>
              ))}
            </div>
          )}
        />
      </FormSection>

      <FormSection title="Account" description="Sign-in is managed securely by Supabase Auth.">
        <FormField label="Signed in as" htmlFor="email">
          <Input id="email" value={email} readOnly disabled className="max-w-sm" />
        </FormField>
      </FormSection>

      <FormActions>
        <Button type="button" variant="ghost" disabled={!isDirty || pending} onClick={() => form.reset(defaults)}>
          Discard changes
        </Button>
        <Button type="submit" disabled={pending || !isDirty}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Save settings
        </Button>
      </FormActions>
    </form>
  );
}
