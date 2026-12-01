import type { Metadata } from "next";

import { BrandMark } from "@/components/layout/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[360px]">
        <div className="mb-8 flex items-center gap-2.5">
          <BrandMark />
          <span className="text-[15px] font-semibold tracking-tight">TailorDesk</span>
        </div>

        <h1 className="text-lg font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Customers, measurements and orders for your shop.</p>

        <div className="mt-6 rounded-lg border bg-card p-5">
          <LoginForm next={next} />
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Access is limited to the shop owner. Contact your administrator if you cannot sign in.
        </p>
      </div>
    </main>
  );
}
