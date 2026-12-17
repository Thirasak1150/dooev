"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Coins, Gauge, X, Zap } from "lucide-react";
import {
  calculateActualMetrics,
  formatInteger,
  formatNumber,
  formatThb,
} from "@/lib/ev-calc";
import type { ChargingSession } from "@/lib/types";

interface ActualCostModalProps {
  session: ChargingSession | null;
  onClose: () => void;
  onSubmit: (
    sessionId: string,
    payload: { actualCostThb: number; actualKwh?: number | null; note?: string }
  ) => Promise<void>;
}

export function ActualCostModal({
  session,
  onClose,
  onSubmit,
}: ActualCostModalProps) {
  const [actualCostStr, setActualCostStr] = useState(
    session?.actualCostThb
      ? String(session.actualCostThb)
      : session
        ? String(Math.round(session.estimatedCostThb))
        : ""
  );
  const [customKwhStr, setCustomKwhStr] = useState(
    session?.actualKwh ? String(session.actualKwh) : ""
  );
  const [showCustomKwh, setShowCustomKwh] = useState(false);
  const [note, setNote] = useState(session?.note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    if (!session) return null;
    const cost = Number(actualCostStr);
    if (!Number.isFinite(cost) || cost <= 0) return null;
    const kwhOverride =
      showCustomKwh && customKwhStr.trim() ? Number(customKwhStr) : null;
    return calculateActualMetrics({
      actualCostThb: cost,
      pricePerKwh: session.pricePerKwh,
      actualKwhOverride: kwhOverride,
      distanceSincePrevKm: session.distanceSincePrevKm,
    });
  }, [session, actualCostStr, showCustomKwh, customKwhStr]);

  if (!session) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    const cost = Number(actualCostStr);
    if (!Number.isFinite(cost) || cost <= 0) {
      setError("กรุณากรอกราคาที่จ่ายจริงเป็นตัวเลขมากกว่า 0");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const kwhOverride =
        showCustomKwh && customKwhStr.trim() && Number(customKwhStr) > 0
          ? Number(customKwhStr)
          : null;
      await onSubmit(session.id, {
        actualCostThb: cost,
        actualKwh: kwhOverride,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-3 sm:items-center backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <CheckCircle2 className="h-3 w-3" />
              ยืนยันยอดชาร์จจริง
            </span>
            <h3 className="mt-1.5 text-lg font-bold text-slate-900">
              ราคาที่จ่ายจริงคือกี่บาท?
            </h3>
            <p className="text-xs text-slate-500">
              {session.carBrand} {session.carModel} · แบต {session.startPercent}%
              → {session.targetPercent}% · ไมล์ {formatInteger(session.odometerKm)}{" "}
              กม.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Comparison box */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3 border border-slate-100 text-xs">
          <div>
            <span className="text-slate-500">ประมาณการไว้</span>
            <p className="mt-0.5 text-sm font-bold text-slate-800">
              ฿{formatThb(session.estimatedCostThb)}
            </p>
            <p className="text-[11px] text-slate-400">
              ~{formatNumber(session.estimatedKwh)} kWh @ {session.pricePerKwh}{" "}
              ฿/หน่วย
            </p>
          </div>
          <div>
            <span className="text-slate-500">ระยะทางจากรอบก่อน</span>
            <p className="mt-0.5 text-sm font-bold text-slate-800">
              {session.distanceSincePrevKm !== null
                ? `${formatInteger(session.distanceSincePrevKm)} กม.`
                : "รอบเริ่มต้น"}
            </p>
            <p className="text-[11px] text-slate-400">
              {session.previousOdometerKm !== null
                ? `จากไมล์ ${formatInteger(session.previousOdometerKm)}`
                : "รอบถัดไปจะคิด ฿/กม. ให้"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ยอดเงินที่จ่ายจริง (บาท)
            </label>
            <div className="relative">
              <Coins className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-600" />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                autoFocus
                value={actualCostStr}
                onChange={(e) => setActualCostStr(e.target.value)}
                placeholder="เช่น 285.50"
                className="w-full rounded-2xl border-2 border-emerald-500/60 bg-emerald-50/30 py-3 pl-11 pr-14 text-xl font-extrabold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                บาท
              </span>
            </div>
          </div>

          {/* Live Calculated Real kWh & Cost/km */}
          {preview && (
            <div className="rounded-2xl bg-slate-900 p-4 text-white">
              <p className="text-[11px] font-medium text-slate-400">
                คำนวณอัตโนมัติจากยอดจ่ายจริง
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-emerald-300">
                    <Zap className="h-3.5 w-3.5" />
                    หน่วยไฟที่ใช้จริง
                  </div>
                  <p className="mt-1 text-lg font-extrabold">
                    {formatNumber(preview.actualKwh)}{" "}
                    <span className="text-xs font-medium text-slate-300">
                      kWh
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-sky-300">
                    <Gauge className="h-3.5 w-3.5" />
                    เฉลี่ยค่าไฟต่อกม.
                  </div>
                  <p className="mt-1 text-lg font-extrabold">
                    {preview.costPerKm !== null ? (
                      <>
                        {formatNumber(preview.costPerKm)}{" "}
                        <span className="text-xs font-medium text-slate-300">
                          ฿/กม.
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-normal text-slate-300">
                        รอรอบถัดไป
                      </span>
                    )}
                  </p>
                </div>
              </div>
              {preview.kmPerKwh !== null && (
                <p className="mt-2 text-center text-xs text-slate-300">
                  อัตราสิ้นเปลืองจริง:{" "}
                  <strong className="text-emerald-300">
                    {formatNumber(preview.kmPerKwh)} กม./kWh
                  </strong>
                </p>
              )}
            </div>
          )}

          {/* Optional exact kWh override */}
          <div>
            <button
              type="button"
              onClick={() => setShowCustomKwh((v) => !v)}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {showCustomKwh
                ? "− ใช้หน่วยไฟคำนวณอัตโนมัติ (ยอดจ่าย ÷ ราคา/หน่วย)"
                : "+ ระบุหน่วยไฟจริง (kWh) จากใบเสร็จเอง (ถ้าต่างจากคำนวณ)"}
            </button>
            {showCustomKwh && (
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={customKwhStr}
                onChange={(e) => setCustomKwhStr(e.target.value)}
                placeholder="เช่น 38.45 kWh"
                className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              โน้ตเพิ่มเติม (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น ชาร์จเร็ว DC ตู้ 120kW, ใช้คูปองส่วนลด"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#00B900] py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-[#00a000] disabled:opacity-60"
          >
            {saving ? "กำลังบันทึก..." : "บันทึกยอดจ่ายจริง & คำนวณสถิติ"}
          </button>
        </form>
      </div>
    </div>
  );
}
