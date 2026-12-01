"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-lg border bg-card px-6 py-16 text-center">
      <div className="mb-3 flex size-9 items-center justify-center rounded-md border bg-subtle text-destructive">
        <AlertTriangle className="size-4" />
      </div>
      <h2 className="text-sm font-semibold">Something went wrong loading this page</h2>
      <p className="mt-1 max-w-md text-[13px] text-muted-foreground">
        Your data is safe. This is usually a temporary connection problem — try again in a moment.
      </p>
      {error.digest ? <p className="num mt-2 text-[11px] text-muted-foreground">Reference: {error.digest}</p> : null}
      <Button variant="outline" className="mt-5" onClick={reset}>
        <RotateCcw />
        Try again
      </Button>
    </div>
  );
}
