import { Suspense } from "react";
import type { Metadata } from "next";
import { LiffAppShell } from "@/components/liff/LiffAppShell";

export const metadata: Metadata = {
  title: "DooEV LIFF — คำนวณค่าชาร์จรถไฟฟ้า & บันทึกประวัติ",
  description:
    "เว็บแอป DooEV สำหรับใช้งานผ่าน LINE LIFF คำนวณค่าชาร์จ EV บันทึกเลขไมล์ และติดตามค่าไฟบาท/กม.",
};

export default function LiffPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dooev-mascot.png"
            alt="DooEV Mascot"
            className="h-20 w-20 object-contain animate-bounce"
          />
          <p className="mt-3 text-xs text-muted-foreground">
            กำลังโหลด DooEV LIFF...
          </p>
        </div>
      }
    >
      <LiffAppShell />
    </Suspense>
  );
}
