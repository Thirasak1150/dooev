"use client";

import { useState } from "react";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { formatNumber, formatThb } from "@/lib/ev-calc";
import type { ChargingSession } from "@/lib/types";

interface LineFollowupToastProps {
  session: ChargingSession;
  mode: "live" | "simulated";
  onClose: () => void;
  onOpenActualModal: (session: ChargingSession) => void;
  onQuickReplyActual: (sessionId: string, actualCostThb: number) => Promise<void>;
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
    <div className="rounded-3xl border border-emerald-200 bg-white p-4 shadow-xl shadow-emerald-900/10">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00B900] text-white">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              LINE OA ส่งข้อความถามยอดจ่ายจริงแล้ว!
              {mode === "simulated" && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  Demo Chat
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-500">
              {mode === "live"
                ? "ตรวจสอบแชท LINE OA ของคุณเพื่อกรอกราคาจ่ายจริงหลังชาร์จเสร็จ"
                : "จำลองข้อความ LINE Flex Message ที่เด้งไปหาลูกค้า"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Simulated LINE Flex Bubble */}
      <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <div className="bg-emerald-600 px-3.5 py-2 text-white">
          <p className="text-xs font-bold flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            ประมาณการค่าชาร์จ {formatThb(session.estimatedCostThb)} บาท (
            {formatNumber(session.estimatedKwh)} kWh)
          </p>
        </div>
        <div className="p-3.5 space-y-2.5">
          <p className="text-xs font-bold text-emerald-900">
            ชาร์จเสร็จแล้ว ราคาที่จ่ายจริงคือกี่บาท?
          </p>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            ระบบจะนำยอดที่จ่ายจริงมาคำนวณหน่วยไฟจริง (kWh) และอัตราค่าไฟต่อกม. (บาท/กม.) จากเลขไมล์รอบหน้าให้อัตโนมัติ
          </p>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenActualModal(session)}
              className="w-full rounded-xl bg-[#00B900] py-2 text-xs font-bold text-white hover:bg-[#00a000]"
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
                placeholder="หรือพิมพ์ตอบยอดจริง เช่น 285"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !quickReply}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                ส่ง
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
