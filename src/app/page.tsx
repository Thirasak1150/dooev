import { Suspense } from "react";
import { LiffAppShell } from "@/components/liff/LiffAppShell";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          กำลังโหลด DooEV...
        </div>
      }
    >
      <LiffAppShell />
    </Suspense>
  );
}
