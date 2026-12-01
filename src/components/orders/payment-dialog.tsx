"use client";

import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addPayment } from "@/lib/actions/orders";
import { formatCurrency, todayISO } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS, paymentSchema, type PaymentFormValues } from "@/lib/validations/order";
import type { z } from "zod";

export function PaymentDialog({ orderId, balance }: { orderId: string; balance: number }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const defaults: PaymentFormValues = {
    orderId,
    amount: balance > 0 ? String(balance) : "",
    paymentDate: todayISO(),
    paymentMethod: "cash",
    notes: "",
  };
  const form = useForm<PaymentFormValues, unknown, z.output<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    if (values.amount > balance) {
      form.setError("amount", { message: `Only ${formatCurrency(balance)} is outstanding` });
      return;
    }
    startTransition(async () => {
      const result = await addPayment(form.getValues());
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as keyof PaymentFormValues, { message });
        }
        toast.error(result.error);
        return;
      }
      toast.success(`${formatCurrency(values.amount)} recorded`);
      setOpen(false);
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) form.reset(defaults);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" disabled={balance <= 0}>
          <Plus /> Record payment
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            Outstanding balance: <span className="num font-medium text-foreground">{formatCurrency(balance)}</span>
          </DialogDescription>
        </DialogHeader>
        <form id="payment-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField label="Amount" htmlFor="amount" required error={errors.amount?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
              <Input id="amount" inputMode="decimal" autoFocus className="num pl-6" {...form.register("amount")} />
            </div>
          </FormField>
          <FormField label="Date" htmlFor="paymentDate" required error={errors.paymentDate?.message}>
            <Input id="paymentDate" type="date" className="num" {...form.register("paymentDate")} />
          </FormField>
          <FormField label="Method" htmlFor="paymentMethod" className="sm:col-span-2">
            <Controller
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="paymentMethod" className="w-full">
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
          <FormField label="Note" htmlFor="paymentNotes" optional error={errors.notes?.message} className="sm:col-span-2">
            <Input id="paymentNotes" placeholder="e.g. Paid on delivery" {...form.register("notes")} />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="payment-form" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : null}
            Save payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
