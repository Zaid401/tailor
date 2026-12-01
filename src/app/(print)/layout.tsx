import { requireUser } from "@/lib/auth";

/** Bare layout for printable documents: no sidebar or header. */
export default async function PrintLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  return <div className="min-h-screen bg-[#eeefec] print:bg-white">{children}</div>;
}
