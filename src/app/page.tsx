import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { listCarModels } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  // Preserve compatibility if a LINE LIFF deep link hits `/` directly
  const sessionId =
    typeof params.sessionId === "string" ? params.sessionId : undefined;
  const action = typeof params.action === "string" ? params.action : undefined;
  const liffState =
    typeof params["liff.state"] === "string" ? params["liff.state"] : undefined;

  if (sessionId || action === "actual" || liffState) {
    const qs = new URLSearchParams();
    if (action) qs.set("action", action);
    if (sessionId) qs.set("sessionId", sessionId);
    if (liffState) qs.set("liff.state", liffState);
    redirect(`/liff${qs.toString() ? `?${qs.toString()}` : ""}`);
  }

  const cars = await listCarModels(false);
  return <LandingPage cars={cars} />;
}
