"use client";

import { useState } from "react";
import { Send, X } from "lucide-react";
import { formatNumber, formatThb } from "@/lib/ev-calc";
import type { ChargingSession } from "@/lib/types";

interface LineFollowupToastProps {
  session: ChargingSession;
  mode: "live" | "simulated";
  onClose: () => void;
  onOpenActualModal: (session: ChargingSession) => void;
  onQuickReplyActual: (
    sessionId: string,
    actualCostThb: number
  ) => Promise<void>;
}

export function LineFollowupToast({
  session,
  mode,
  onClose,
  onOpenActualModal,
  onQuickReplyActual,
}: LineFollowupToastProps) {
  const [quickReply, setQuickReply] = useState("");
  const [sending, setSending] = useState(false);

  async function handleQuickSend(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(quickReply);
    if (!Number.isFinite(val) || val <= 0) return;
    setSending(true);
    try {
      await onQuickReplyActual(session.id, val);
      onClose();
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-card shadow-sm dark:border-emerald-400/30">
      <header className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dooev-icon.png"
            alt="DooEV Bot"
            className="h-7 w-7 shrink-0 rounded-full border border-emerald-200 bg-white object-contain p-0.5 dark:border-emerald-400/30 dark:bg-card"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">
              DooEV Bot ส่ง LINE ถามยอดจ่ายจริงแล้ว
            </p>
          </div>
          {mode === "simulated" && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.2 text-[10px] font-medium text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
              Demo
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </header>

      <div className="p-4 space-y-3">
        <div className="rounded-xl border border-border bg-secondary/60 p-3">
          <p className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            ประมาณการ ฿{formatThb(session.estimatedCostThb)} (
            {formatNumber(session.estimatedKwh)} kWh)
          </p>
          <p className="mt-1 text-xs font-semibold text-foreground">
            ชาร์จเสร็จแล้ว ราคาที่จ่ายจริงคือกี่บาท?
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {mode === "live"
              ? "ตอบตัวเลขยอดเงินในแชท LINE OA หรือกดปุ่มด้านล่างเพื่อคำนวณ kWh จริงและบาท/กม."
              : "กดปุ่มด้านล่าง หรือพิมพ์ยอดเงินที่จ่ายจริง (เช่น 285) เพื่อจำลองการตอบกลับในแชท LINE"}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onOpenActualModal(session)}
            className="h-9 w-full rounded-full bg-[#00B900] text-xs font-semibold text-white transition hover:bg-[#00a000]"
          >
            กรอกราคาที่จ่ายจริงตอนนี้
          </button>

          <form onSubmit={handleQuickSend} className="flex gap-1.5">
            <input
              type="number"
              step="0.01"
              min="1"
              value={quickReply}
              onChange={(e) => setQuickReply(e.target.value)}
              placeholder="หรือพิมพ์ยอดจริง เช่น 285"
              className="h-9 flex-1 rounded-full border border-input bg-card px-3.5 font-mono text-xs text-foreground outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={sending || !quickReply}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40 dark:bg-primary"
            >
              <Send className="h-3.5 w-3.5" />
              ส่ง
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
