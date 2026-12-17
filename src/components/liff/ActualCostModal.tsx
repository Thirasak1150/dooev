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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-2xl max-h-[92vh] overflow-y-auto">
        <header className="flex items-start justify-between border-b border-border/70 px-5 py-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              ยืนยันยอดจ่ายจริง
            </span>
            <h3 className="mt-1.5 text-base font-semibold text-foreground">
              ราคาที่จ่ายจริงคือกี่บาท?
            </h3>
            <p className="font-mono text-[11px] text-muted-foreground">
              {session.carBrand} {session.carModel} · {session.startPercent}%→
              {session.targetPercent}% · ไมล์ {formatInteger(session.odometerKm)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="p-5 space-y-4">
          {/* Reference summary */}
          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-secondary/60 p-3 text-xs">
            <div>
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                ประมาณการไว้
              </span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                ฿{formatThb(session.estimatedCostThb)}
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                ~{formatNumber(session.estimatedKwh)} kWh @ {session.pricePerKwh}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                ระยะทางจากรอบก่อน
              </span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                {session.distanceSincePrevKm !== null
                  ? `${formatInteger(session.distanceSincePrevKm)} กม.`
                  : "รอบเริ่มต้น"}
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                {session.previousOdometerKm !== null
                  ? `จากไมล์ ${formatInteger(session.previousOdometerKm)}`
                  : "รอบหน้าจะคำนวณ ฿/กม."}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                ยอดเงินที่จ่ายจริง (บาท)
              </span>
              <div className="relative">
                <Coins className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-primary" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  autoFocus
                  value={actualCostStr}
                  onChange={(e) => setActualCostStr(e.target.value)}
                  placeholder="285.50"
                  className="h-12 w-full rounded-xl border border-primary/50 bg-card pl-10 pr-14 font-mono text-xl font-bold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                  บาท
                </span>
              </div>
            </label>

            {/* Live Calculated Real kWh & Cost/km */}
            {preview && (
              <div className="charging-slot rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 dark:border-emerald-400/30 dark:bg-emerald-950/20">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      <Zap className="h-3 w-3" />
                      หน่วยไฟใช้จริง
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                      {formatNumber(preview.actualKwh)}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        kWh
                      </span>
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-primary">
                      <Gauge className="h-3 w-3" />
                      เฉลี่ยค่าไฟ
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                      {preview.costPerKm !== null ? (
                        <>
                          {formatNumber(preview.costPerKm)}
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            ฿/กม.
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-normal text-muted-foreground">
                          รอรอบถัดไป
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                {preview.kmPerKwh !== null && (
                  <p className="mt-2 border-t border-emerald-200/70 pt-2 text-center font-mono text-[11px] text-emerald-700 dark:border-emerald-400/20 dark:text-emerald-300">
                    อัตราสิ้นเปลืองจริง {formatNumber(preview.kmPerKwh)} กม./kWh
                  </p>
                )}
              </div>
            )}

            {/* Optional exact kWh override */}
            <div>
              <button
                type="button"
                onClick={() => setShowCustomKwh((v) => !v)}
                className="text-xs font-medium text-primary hover:underline"
              >
                {showCustomKwh
                  ? "− ใช้หน่วยไฟคำนวณอัตโนมัติ (ยอดจ่าย ÷ ราคา/หน่วย)"
                  : "+ ระบุหน่วยไฟจริง (kWh) จากใบเสร็จเอง"}
              </button>
              {showCustomKwh && (
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={customKwhStr}
                  onChange={(e) => setCustomKwhStr(e.target.value)}
                  placeholder="เช่น 38.45 kWh"
                  className="mt-2 h-9 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm text-foreground outline-none focus:border-primary"
                />
              )}
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                หมายเหตุ (ไม่บังคับ)
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น ตู้ DC 120kW, ใช้คูปองส่วนลด"
                className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </label>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              {saving ? "กำลังบันทึก..." : "บันทึกยอดจ่ายจริง & คำนวณสถิติ"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
