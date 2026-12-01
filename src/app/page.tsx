import { redirect } from "next/navigation";

/** The proxy already routes "/" by session; this is a fallback. */
export default function Home() {
  redirect("/dashboard");
}
