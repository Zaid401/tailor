import { cn } from "@/lib/utils";

/** TailorDesk mark: a tape-measure ring drawn in two strokes. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground", className)}
      aria-hidden
    >
      <svg viewBox="0 0 20 20" className="size-[55%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <circle cx="9" cy="9" r="5.5" />
        <circle cx="9" cy="9" r="1.6" />
        <path d="M14.5 9v5.5h3" />
        <path d="M9 3.5v1.4M3.5 9h1.4M9 13.1v1.4" />
      </svg>
    </span>
  );
}
