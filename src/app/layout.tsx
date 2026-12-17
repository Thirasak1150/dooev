import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "EV Charge LIFF — คำนวณค่าชาร์จรถไฟฟ้า & บันทึกประวัติ",
  description:
    "คำนวณค่าชาร์จ EV ล่วงหน้าจากรุ่นรถและขนาดแบต บันทึกเลขไมล์ ติดตามค่าไฟบาท/กม. และแจ้งเตือนถามราคาจ่ายจริงผ่าน LINE",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#059669",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${notoSansThai.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
