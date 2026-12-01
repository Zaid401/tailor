"use client";

import { useOptimistic, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ORDER_STATUS_META } from "@/components/common/status-badge";
import { updateOrderStatus } from "@/lib/actions/orders";
import { cn } from "@/lib/utils";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/validations/order";

/** Vertical status track; click a step to move the order there. */
export function OrderStatusControl({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(status);

  const flow: OrderStatus[] = ORDER_STATUSES.filter((s) => s !== "cancelled");
  const reached = flow.indexOf(optimistic);

  function move(next: OrderStatus) {
    if (next === optimistic || pending) return;
    startTransition(async () => {
      setOptimistic(next);
      const result = await updateOrderStatus(orderId, next);
      if (!result.ok) toast.error(result.error);
      else toast.success(`Marked as ${ORDER_STATUS_META[next].label.toLowerCase()}`);
    });
  }

  return (
    <div className="p-2">
      <ol className="space-y-0.5">
        {flow.map((s, i) => {
          const done = optimistic !== "cancelled" && i < reached;
          const current = s === optimistic;
          return (
            <li key={s}>
              <button
                type="button"
                onClick={() => move(s)}
                disabled={pending}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-[13px] transition-colors hover:bg-subtle disabled:cursor-wait",
                  current && "bg-accent hover:bg-accent",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                    done && "border-primary bg-primary text-primary-foreground",
                    current && "border-primary text-primary ring-3 ring-primary/15",
                    !done && !current && "text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3" /> : current && pending ? <Loader2 className="size-3 animate-spin" /> : i + 1}
                </span>
                <span className={cn(current ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {ORDER_STATUS_META[s].label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-1 border-t pt-1">
        <button
          type="button"
          onClick={() => move(optimistic === "cancelled" ? "pending" : "cancelled")}
          disabled={pending}
          className={cn(
            "w-full rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-subtle",
            optimistic === "cancelled" ? "font-medium text-destructive" : "text-muted-foreground hover:text-destructive",
          )}
        >
          {optimistic === "cancelled" ? "Cancelled — click to reopen as pending" : "Cancel order"}
        </button>
      </div>
    </div>
  );
}
