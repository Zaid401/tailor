"use client";

import Link from "next/link";
import { ArrowLeft, Download, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PrintToolbarProps {
  backHref: string;
  backLabel: string;
  pdfHref?: string;
  title: string;
}

export function PrintToolbar({ backHref, backLabel, pdfHref, title }: PrintToolbarProps) {
  return (
    <div className="no-print sticky top-0 z-10 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[794px] items-center gap-2 px-4">
        <Button asChild variant="ghost" size="sm">
          <Link href={backHref}>
            <ArrowLeft /> {backLabel}
          </Link>
        </Button>
        <p className="mx-2 hidden truncate text-[13px] text-muted-foreground sm:block">{title}</p>
        <div className="ml-auto flex items-center gap-2">
          {pdfHref ? (
            <Button asChild variant="outline">
              <a href={pdfHref} download>
                <Download /> Download PDF
              </a>
            </Button>
          ) : null}
          <Button onClick={() => window.print()}>
            <Printer /> Print
          </Button>
        </div>
      </div>
    </div>
  );
}
