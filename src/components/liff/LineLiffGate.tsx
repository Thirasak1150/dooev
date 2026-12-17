"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  MessageCircle,
  QrCode,
  Smartphone,
} from "lucide-react";
import { getLineConfigPublic } from "@/lib/line-links";

interface LineLiffGateProps {
  onEnterPreview: () => void;
}

export function LineLiffGate({ onEnterPreview }: LineLiffGateProps) {
  const { primaryLineUrl, liffUrl, oaUrl, lineOaId, isConfigured } =
    getLineConfigPublic();

  const qrTarget = primaryLineUrl;
  const qrImageSrc = qrTarget
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(qrTarget)}`
    : null;

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-8 text-[#0f172a]">
      <div className="mx-auto max-w-md space-y-4">
        {/* Top Back Link */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าแรก DooEV
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-[#06C755]" />
            LINE LIFF
          </span>
        </div>

        {/* Main Card */}
        <section className="overflow-hidden rounded-[24px] border border-border bg-card shadow-sm">
          <div className="bg-gradient-to-b from-[#f0fdf4] to-white px-6 pb-5 pt-7 text-center border-b border-border/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/dooev-mascot.png"
              alt="DooEV Mascot"
              className="mx-auto h-28 w-28 object-contain drop-shadow-[0_10px_20px_rgba(16,185,129,.18)]"
            />
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#06C755]/10 px-3 py-1 text-[11px] font-semibold text-[#059669]">
              <MessageCircle className="h-3.5 w-3.5" />
              ใช้งานผ่านแอป LINE เท่านั้นเพื่อความครบสมบูรณ์
            </span>
            <h1 className="mt-3 text-xl font-bold tracking-tight text-foreground">
              เปิดใช้งาน DooEV ผ่าน LINE LIFF
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              เพื่อให้ระบบผูกบัญชี LINE อัตโนมัติ บันทึกประวัติการชาร์จรถของคุณ และส่งข้อความ LINE เด้งถามราคาที่จ่ายจริงหลังชาร์จเสร็จ
            </p>
          </div>

          <div className="space-y-5 p-6">
            {/* Benefits */}
            <ul className="space-y-2.5 text-xs text-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#06C755]" />
                <span>
                  <strong>ไม่ต้องสมัครสมาชิกหรือจำรหัสผ่าน</strong> — เข้าผ่าน LINE LIFF ซิงค์โปรไฟล์ให้อัตโนมัติ
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#06C755]" />
                <span>
                  <strong>LINE เด้งถามยอดจ่ายจริงหลังชาร์จ</strong> — พิมพ์ตัวเลขตอบในแชทเพื่อคำนวณ kWh จริงและบาท/กม. ได้เลย
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#06C755]" />
                <span>
                  <strong>ประวัติการชาร์จติดตัวตลอด</strong> — เปิดดูสถิติและเลขไมล์ของรถทุกคันได้ทุกเมื่อจากห้องแชท LINE
                </span>
              </li>
            </ul>

            {/* Open in LINE CTA + QR Code */}
            {isConfigured && primaryLineUrl ? (
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 text-center">
                <a
                  href={primaryLineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#06C755] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#05b34c]"
                >
                  <MessageCircle className="h-4.5 w-4.5" />
                  {liffUrl ? "เปิด DooEV ในแอป LINE" : "เพิ่มเพื่อน LINE OA DooEV"}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                {oaUrl && liffUrl && oaUrl !== liffUrl && (
                  <a
                    href={oaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                  >
                    เพิ่มเพื่อน LINE OA {lineOaId ? `(${lineOaId})` : "DooEV"}
                  </a>
                )}

                {qrImageSrc && (
                  <div className="pt-2">
                    <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-border bg-white p-3 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrImageSrc}
                        alt="QR Code เปิด DooEV ใน LINE"
                        className="h-36 w-36 rounded-lg"
                      />
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <QrCode className="h-3.5 w-3.5 text-[#06C755]" />
                        สแกนด้วยมือถือเพื่อเปิดใน LINE
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                  <Smartphone className="h-4 w-4 text-[#06C755]" />
                  วิธีเปิดใช้งานผ่าน LINE LIFF
                </div>
                <ol className="list-decimal space-y-1.5 pl-4 text-xs text-slate-700 leading-relaxed">
                  <li>เปิดแอป <strong>LINE</strong> บนมือถือแล้วเข้าห้องแชท <strong>LINE OA DooEV</strong></li>
                  <li>แตะเมนูลัด <strong>&ldquo;คำนวณค่าชาร์จ EV&rdquo;</strong> เพื่อเปิดหน้า LINE LIFF</li>
                  <li>เลือกรุ่นรถ กรอก % แบต และเลขไมล์ จากนั้นรับข้อความถามยอดจ่ายจริงในแชท LINE ได้ทันที</li>
                </ol>
              </div>
            )}

            {/* Subtle browser preview button for testing/demo */}
            <div className="border-t border-border/70 pt-4 text-center space-y-2">
              <button
                type="button"
                onClick={onEnterPreview}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-border bg-white px-4 text-xs font-medium text-muted-foreground transition hover:border-input hover:text-foreground"
              >
                <Eye className="h-3.5 w-3.5" />
                ทดลองดูตัวอย่างหน้าแอปในเบราว์เซอร์ (Preview)
              </button>
              <p className="text-[11px] text-muted-foreground">
                โหมดตัวอย่างใช้เพื่อชมหน้าตาแอปบนเว็บเท่านั้น การใช้งานจริงแนะนำเปิดผ่านแอป LINE
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
