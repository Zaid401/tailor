import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="num text-xs font-medium tracking-wide text-muted-foreground">404</p>
      <h1 className="mt-2 text-lg font-semibold tracking-tight">This page could not be found</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        The record may have been deleted, or the link is incorrect.
      </p>
      <Button asChild variant="outline" className="mt-6">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}
