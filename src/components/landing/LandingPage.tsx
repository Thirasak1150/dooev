"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Car,
  CheckCircle2,
  ChevronRight,
  Gauge,
  History,
  MessageCircle,
  Smartphone,
  Zap,
} from "lucide-react";
import { getLineConfigPublic } from "@/lib/line-links";
import type { CarModel } from "@/lib/types";
import { MiniCalculator } from "./MiniCalculator";

interface LandingPageProps {
  cars: CarModel[];
}

const FEATURES = [
  {
    icon: Calculator,
    title: "รู้ค่าชาร์จก่อนเสียบหัวจ่าย",
    body: "แค่เลือกรุ่นรถ ระบบดึงขนาดแบตเตอรี่ (kWh) อัตโนมัติ ใส่ % แบตกับราคาตู้ ก็รู้ยอดเงินที่ต้องเตรียมได้ทันที",
  },
  {
    icon: MessageCircle,
    title: "LINE เด้งถามราคาจ่ายจริงอัตโนมัติ",
    body: "หลังคำนวณ DooEV Bot ส่งข้อความ Flex Message เข้าแชท LINE กดกรอกหรือพิมพ์ตัวเลขยอดเงินตอบกลับได้เลย",
  },
  {
    icon: Gauge,
    title: "คำนวณ kWh จริงและบาท/กม.",
    body: "บันทึกเลขไมล์ทุกรอบชาร์จ ระบบเทียบระยะทางจากรอบก่อน คำนวณค่าไฟจริงต่อกิโลเมตรและอัตราสิ้นเปลือง กม./kWh ให้ครบ",
  },
  {
    icon: History,
    title: "ประวัติการชาร์จแยกตามรถทุกคัน",
    body: "เก็บสถิติยอดจ่ายจริงสะสม หน่วยไฟรวม และระยะทางที่วิ่งจริง รองรับการเพิ่มและสลับรถ EV หลายคันในบัญชีเดียว",
  },
  {
    icon: Smartphone,
    title: "ใช้ผ่าน LINE LIFF ไม่ต้องโหลดแอป",
    body: "เปิดจากแชท LINE OA ได้ทันที ล็อกอินอัตโนมัติด้วยบัญชี LINE หรือเปิดลองใช้งานผ่านเว็บปกติได้ทันที",
  },
  {
    icon: Car,
    title: "รองรับรุ่นรถ EV ยอดนิยมในไทย",
    body: "มีขนาดแบตมาตรฐานของรถ EV รุ่นฮิตครบทุกค่าย พร้อมปุ่มเลือกเรตค่าไฟสถานีในไทยทั้งชาร์จบ้าน TOU และตู้ DC Fast",
  },
] as const;

const STEPS = [
  {
    title: "เลือกรุ่นรถ EV ของคุณ",
    body: "เลือกจากคลังรุ่นรถ EV ยอดนิยมในไทย ระบบรู้ขนาดแบต (kWh) ทันทีโดยไม่ต้องจำเอง",
  },
  {
    title: "กรอก % แบต ราคาตู้ และเลขไมล์",
    body: "เลื่อน % แบตเริ่มต้นถึงเป้าหมาย เลือกราคาสถานีและใส่เลขไมล์ปัจจุบัน ระบบคำนวณให้ทันที",
  },
  {
    title: "ตอบราคาที่จ่ายจริงผ่าน LINE",
    body: "ชาร์จเสร็จแล้ว DooEV Bot เด้งถามในแชท LINE กดปุ่มหรือพิมพ์ยอดเงิน (เช่น 285) ตอบกลับได้เลย",
  },
  {
    title: "เห็นหน่วยไฟจริงและบาท/กม.",
    body: "ระบบคำนวณ kWh จริง ระยะทางที่วิ่งมา และเฉลี่ยบาท/กม. เก็บเป็นประวัติรถของคุณอัตโนมัติ",
  },
] as const;

function LineCta({
  href,
  external,
  className,
  children,
}: {
  href: string;
  external: boolean;
  className: string;
  children: React.ReactNode;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function LandingPage({ cars }: LandingPageProps) {
  const uniqueBrands = Array.from(new Set(cars.map((c) => c.brand))).slice(
    0,
    10
  );
  const { primaryLineUrl } = getLineConfigPublic();
  const lineHref = primaryLineUrl || "/liff";
  const isExternalLine = Boolean(primaryLineUrl);

  return (
    <main className="min-h-screen bg-[#ffffff] text-[#1d1d1f] antialiased">
      {/* Frosted glass navbar — Light Apple minimal */}
      <header className="sticky top-0 z-40 border-b border-black/[.08] bg-[rgba(251,251,253,.85)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/dooev-icon.png"
              alt="DooEV"
              className="h-7 w-7 rounded-full border border-border bg-white object-contain p-0.5"
            />
            <span className="text-sm font-bold tracking-tight">
              Doo<span className="text-emerald-600">EV</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <a
              href="#try"
              className="text-xs text-black/70 transition hover:text-black"
            >
              ทดลองคำนวณ
            </a>
            <a
              href="#features"
              className="text-xs text-black/70 transition hover:text-black"
            >
              ฟีเจอร์ทั้งหมด
            </a>
            <a
              href="#how"
              className="text-xs text-black/70 transition hover:text-black"
            >
              วิธีใช้งาน
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <LineCta
              href={lineHref}
              external={isExternalLine}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#06C755] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#05b34c]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              ใช้งานผ่าน LINE
            </LineCta>
          </div>
        </div>
      </header>

      {/* Hero — clean white, big gradient headline + Mascot & Live Preview stage */}
      <section className="relative overflow-hidden bg-[#ffffff]">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold tracking-wide text-emerald-700">
            <Zap className="h-3 w-3" />
            LINE LIFF WEB APP สำหรับคนใช้รถ EV
          </p>

          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold leading-[1.12] tracking-tight sm:text-6xl">
            <span className="gradient-heading bg-gradient-to-r from-[#0071e3] via-[#10b981] to-[#0ea5a4] bg-clip-text text-transparent">
              รู้ค่าชาร์จ EV ล่วงหน้า
            </span>
            <br />
            <span className="text-[#1d1d1f]">
              เก็บประวัติบาท/กม. ครบใน LINE
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#6e6e73] sm:text-lg">
            ไม่ต้องเดาอีกต่อไปว่าการชาร์จรอบนี้จะกี่บาท แค่เลือกรุ่นรถ กรอก % แบต ราคาสถานี และเลขไมล์{" "}
            <strong className="font-semibold text-foreground">DooEV</strong>{" "}
            คำนวณให้ทันที พร้อมส่ง LINE ถามราคาจ่ายจริงหลังชาร์จเสร็จเพื่อสรุปหน่วยไฟจริงและค่าไฟต่อกม.
          </p>

          {/* Hero CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:gap-5">
            <LineCta
              href={lineHref}
              external={isExternalLine}
              className="relative overflow-hidden inline-flex h-11 items-center gap-2 rounded-full bg-[#06C755] px-7 text-sm font-semibold text-white shadow-sm transition hover:bg-[#05b34c]"
            >
              <span className="shine-overlay pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
              <span className="relative z-10 flex items-center gap-2">
                <MessageCircle className="h-4 w-4" />
                เปิดใช้งานผ่าน LINE LIFF
                <ArrowRight className="h-4 w-4" />
              </span>
            </LineCta>

            <a
              href="#try"
              className="inline-flex h-11 items-center rounded-full border border-black/15 px-6 text-sm font-medium text-[#1d1d1f] transition hover:border-black/30 hover:bg-black/[.03]"
            >
              ลองคำนวณหน้าเว็บ
            </a>

            <a
              href="#how"
              className="inline-flex items-center gap-0.5 text-sm font-medium text-[#06c] transition hover:underline"
            >
              วิธีเปิดใช้ใน LINE
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>

          {/* Stage Showcase — DooEV Mascot + Animated Energy Bolt + Live Phone Preview */}
          <div className="relative mx-auto mt-14 max-w-4xl">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-6 -bottom-4 h-32 rounded-[100%] bg-gradient-to-r from-emerald-200/70 via-sky-200/60 to-teal-200/70 blur-3xl"
            />

            <div className="relative grid items-center gap-6 rounded-[28px] border border-black/[.07] bg-[#fbfbfd] p-6 text-left shadow-[0_24px_70px_rgba(0,0,0,.09)] sm:p-8 md:grid-cols-12">
              {/* Mascot Left */}
              <div className="flex flex-col items-center text-center md:col-span-4">
                <div className="relative">
                  <div
                    aria-hidden
                    className="absolute -bottom-1 left-1/2 h-4 w-32 -translate-x-1/2 rounded-[100%] bg-black/12 blur-md"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/dooev-mascot.png"
                    alt="DooEV Green Lightning Mascot"
                    className="relative h-44 w-44 object-contain drop-shadow-[0_14px_24px_rgba(16,185,129,.18)] sm:h-52 sm:w-52"
                  />
                </div>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  ผู้ช่วยคำนวณค่าชาร์จ EV ใน LINE
                </span>
              </div>

              {/* Live Preview Cards Right */}
              <div className="space-y-3.5 md:col-span-8">
                {/* Mockup 1: LIFF Estimator Card */}
                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-semibold text-foreground">
                        BYD ATTO 3 Extended Range
                      </span>
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                      60.48 kWh
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1 space-y-1.5">
                      <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
                        <span>แบต 20% → 80%</span>
                        <span>7.50 ฿/kWh · ไมล์ 12,280</span>
                      </div>
                      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div className="absolute inset-y-0 left-0 w-[20%] bg-slate-400/60" />
                        <div className="charging-stripes absolute inset-y-0 left-[20%] w-[60%] bg-emerald-500/40 border-r-2 border-emerald-500" />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-muted-foreground">
                        ประมาณการ
                      </p>
                      <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                        ฿272.16
                      </p>
                    </div>
                  </div>
                </div>

                {/* Animated connector between LIFF and LINE OA */}
                <div className="relative mx-auto flex h-5 w-48 items-center">
                  <div className="h-[2px] w-full rounded-full bg-emerald-500/25" />
                  <span className="energy-bolt" />
                </div>

                {/* Mockup 2: LINE OA Auto Follow-up & Actual Summary */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                    <div className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/brand/dooev-icon.png"
                        alt="DooEV Bot"
                        className="h-6 w-6 rounded-full border border-emerald-200 bg-white p-0.5"
                      />
                      <span className="text-[11px] font-semibold text-emerald-800">
                        LINE OA เด้งถามอัตโนมัติ
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-foreground">
                      &ldquo;ชาร์จเสร็จแล้ว ราคาที่จ่ายจริงคือกี่บาท?&rdquo;
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      กดปุ่มในแชท หรือพิมพ์ตอบตัวเลข เช่น{" "}
                      <span className="font-mono font-semibold text-foreground">
                        265
                      </span>{" "}
                      ได้เลย
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        บันทึกครบแล้ว
                      </span>
                      <span className="font-mono text-muted-foreground">
                        +280 กม.
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono">
                      <div>
                        <span className="block font-sans text-[10px] text-muted-foreground">
                          ไฟที่ใช้จริง
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          35.33 kWh
                        </span>
                      </div>
                      <div>
                        <span className="block font-sans text-[10px] text-muted-foreground">
                          เฉลี่ยค่าไฟ
                        </span>
                        <span className="text-sm font-bold text-primary">
                          0.95 ฿/กม.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Supported EV Brands Row */}
          {uniqueBrands.length > 0 && (
            <div className="mt-12 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span className="mr-1 text-[11px] font-medium">
                รองรับรถ EV ยอดนิยมในไทย:
              </span>
              {uniqueBrands.map((brand) => (
                <span
                  key={brand}
                  className="rounded-full border border-border bg-card px-3 py-1 font-mono text-[11px] font-medium text-foreground/80"
                >
                  {brand}
                </span>
              ))}
              <span className="rounded-full border border-dashed border-input px-3 py-1 text-[11px] text-muted-foreground">
                + อัปเดตรุ่นใหม่ต่อเนื่อง
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Calculator Preview Band */}
      <section id="try" className="scroll-mt-16 bg-[#f5f5f7] py-16 sm:py-22">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-600">
              LIVE PREVIEW
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              ลองคำนวณค่าชาร์จ EV ได้ทันทีตรงนี้
            </h2>
            <p className="mt-2.5 text-sm text-[#6e6e73]">
              เลือกรุ่นรถจริงจากฐานข้อมูลของเรา ปรับ % แบต และเลือกราคาตู้ชาร์จเพื่อดูผลลัพธ์แบบเรียลไทม์
            </p>
          </div>

          <MiniCalculator cars={cars} />
        </div>
      </section>

      {/* Features — Apple light gray band with crisp white cards */}
      <section
        id="features"
        className="scroll-mt-16 bg-[#f5f5f7] pb-20 pt-4 sm:pb-24"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              ออกแบบมาเพื่อคนใช้รถ EV โดยเฉพาะ
            </h2>
            <p className="mt-2.5 text-sm text-[#6e6e73]">
              ช่วยให้ทุกการชาร์จของคุณโปร่งใส รู้ค่าไฟล่วงหน้า และเห็นต้นทุนจริงต่อกิโลเมตร
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-[24px] bg-[#ffffff] p-6 shadow-[0_2px_12px_rgba(0,0,0,.04)] transition hover:shadow-[0_8px_28px_rgba(0,0,0,.08)]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-[#1d1d1f]">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">
                    {f.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works — crisp white, numbered steps */}
      <section id="how" className="scroll-mt-16 bg-[#ffffff] py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            ใช้งานง่ายใน 4 ขั้นตอน
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-center text-sm text-[#6e6e73]">
            ทุกอย่างเชื่อมกันระหว่าง LINE LIFF และแชท LINE OA แบบไร้รอยต่อ
          </p>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="text-center">
                <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#1d1d1f] font-mono text-xs font-semibold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-sm font-semibold">{s.title}</h3>
                <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-[#6e6e73]">
                  {s.body}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <LineCta
              href={lineHref}
              external={isExternalLine}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#059669] transition hover:underline"
            >
              เปิดใช้งาน DooEV ผ่าน LINE LIFF
              <ChevronRight className="h-4 w-4" />
            </LineCta>
          </div>
        </div>
      </section>

      {/* Final CTA — Bright soft-emerald/sky Apple light stage */}
      <section className="relative overflow-hidden border-t border-black/[.06] bg-gradient-to-b from-[#f0fdf4] via-[#ecfeff]/60 to-[#f5f5f7]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[85%] -translate-x-1/2 rounded-full bg-gradient-to-r from-emerald-200/60 via-sky-200/50 to-teal-200/60 blur-3xl"
        />

        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-24">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dooev-mascot.png"
            alt="DooEV Mascot"
            className="mx-auto h-24 w-24 object-contain drop-shadow-[0_10px_24px_rgba(16,185,129,.22)]"
          />
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-5xl">
            เริ่มเก็บประวัติชาร์จ EV กับ DooEV
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#6e6e73] sm:text-base">
            รู้ค่าชาร์จก่อนเริ่ม เก็บเลขไมล์ทุกทริป และรู้ค่าไฟจริงบาท/กม. ผ่าน LINE ของคุณ
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <LineCta
              href={lineHref}
              external={isExternalLine}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#06C755] px-7 text-sm font-bold text-white shadow-sm transition hover:bg-[#05b34c]"
            >
              <MessageCircle className="h-4.5 w-4.5" />
              เปิดใช้งานผ่าน LINE LIFF
            </LineCta>
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-border bg-[#f5f5f7] py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/dooev-icon.png"
              alt="DooEV"
              className="h-5 w-5 rounded-full bg-white object-contain p-0.5"
            />
            <span className="font-semibold text-foreground">DooEV</span>
            <span>· EV Charging Cost & Mileage Tracker via LINE LIFF</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#try" className="hover:text-foreground transition">
              ทดลองคำนวณ
            </a>
            <LineCta
              href={lineHref}
              external={isExternalLine}
              className="hover:text-foreground transition"
            >
              ใช้งานผ่าน LINE LIFF
            </LineCta>
          </div>
        </div>
      </footer>
    </main>
  );
}
