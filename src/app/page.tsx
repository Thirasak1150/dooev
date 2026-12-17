import { Suspense } from "react";
import { LiffAppShell } from "@/components/liff/LiffAppShell";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          กำลังโหลด EV Charge LIFF...
        </div>
      }
    >
      <LiffAppShell />
    </Suspense>
  );
}
