"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Gauge,
  MapPin,
  RefreshCw,
  Zap,
} from "lucide-react";
import {
  calculateChargeEstimate,
  formatInteger,
  formatNumber,
  formatThb,
  THAI_STATION_PRICE_PRESETS,
} from "@/lib/ev-calc";
import type { ChargingSession, UserVehicle, VehicleStats } from "@/lib/types";

interface ChargeCalculatorProps {
  activeVehicle: UserVehicle;
  stats: VehicleStats;
  pendingSession: ChargingSession | null;
  onSwitchCarClick: () => void;
  onOpenActualModal: (session: ChargingSession) => void;
  onCreateSession: (payload: {
    startPercent: number;
    targetPercent: number;
    pricePerKwh: number;
    odometerKm: number;
    stationName?: string;
  }) => Promise<void>;
}

export function ChargeCalculator({
  activeVehicle,
  stats,
  pendingSession,
  onSwitchCarClick,
  onOpenActualModal,
  onCreateSession,
}: ChargeCalculatorProps) {
  const [startPercent, setStartPercent] = useState(20);
  const [targetPercent, setTargetPercent] = useState(80);
  const [pricePerKwh, setPricePerKwh] = useState("7.5");
  const [odometerKm, setOdometerKm] = useState(
    stats.latestOdometerKm ? String(stats.latestOdometerKm + 250) : ""
  );
  const [stationName, setStationName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericPrice = Number(pricePerKwh) || 0;
  const numericOdo = odometerKm.trim() !== "" ? Number(odometerKm) : null;

  const estimate = useMemo(() => {
    return calculateChargeEstimate({
      batteryKwh: activeVehicle.effectiveBatteryKwh,
      startPercent,
      targetPercent,
      pricePerKwh: numericPrice,
    });
  }, [activeVehicle.effectiveBatteryKwh, startPercent, targetPercent, numericPrice]);

  const distancePreview = useMemo(() => {
    if (
      numericOdo === null ||
      !Number.isFinite(numericOdo) ||
      stats.latestOdometerKm === null
    ) {
      return null;
    }
    const diff = numericOdo - stats.latestOdometerKm;
    return diff > 0 ? diff : null;
  }, [numericOdo, stats.latestOdometerKm]);

  function handleStartChange(val: number) {
    const clamped = Math.max(0, Math.min(99, val));
    setStartPercent(clamped);
    if (targetPercent <= clamped) {
      setTargetPercent(Math.min(100, clamped + 5));
    }
  }

  function handleTargetChange(val: number) {
    const clamped = Math.max(1, Math.min(100, val));
    setTargetPercent(clamped);
    if (startPercent >= clamped) {
      setStartPercent(Math.max(0, clamped - 5));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (targetPercent <= startPercent) {
      setError("% แบตที่ต้องการต้องมากกว่า % แบตก่อนเริ่มชาร์จ");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("กรุณากรอกราคาค่าไฟของสถานี (บาท/kWh)");
      return;
    }
    if (numericOdo === null || !Number.isFinite(numericOdo) || numericOdo < 0) {
      setError("กรุณากรอกเลขไมล์ปัจจุบันของรถ เพื่อบันทึกประวัติและคำนวณบาท/กม.");
      return;
    }

    setSubmitting(true);
    try {
      await onCreateSession({
        startPercent,
        targetPercent,
        pricePerKwh: numericPrice,
        odometerKm: numericOdo,
        stationName: stationName.trim() || undefined,
      });
      setStationName("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกข้อมูล"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Pending actual cost reminder banner */}
      {pendingSession && (
        <button
          type="button"
          onClick={() => onOpenActualModal(pendingSession)}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-3 text-left transition hover:border-amber-300 dark:border-amber-400/30 dark:bg-amber-400/10"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                มีรอบชาร์จรอใส่ราคาที่จ่ายจริง
              </p>
              <p className="truncate font-mono text-[11px] text-amber-700 dark:text-amber-300/90">
                {pendingSession.startPercent}% → {pendingSession.targetPercent}%
                · ~฿{formatThb(pendingSession.estimatedCostThb)}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/20 dark:text-amber-200">
            กรอกยอด
          </span>
        </button>
      )}

      {/* Active EV Bay Card — OCPP-Plankton ChargerUnit inspired */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <header className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {activeVehicle.brand} {activeVehicle.model}
              </p>
              {activeVehicle.nickname && (
                <p className="truncate text-[11px] text-muted-foreground">
                  {activeVehicle.nickname}
                  {activeVehicle.licensePlate
                    ? ` · ${activeVehicle.licensePlate}`
                    : ""}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchCarClick}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-border bg-secondary px-2.5 text-[11px] font-medium text-muted-foreground transition hover:border-input hover:text-foreground active:scale-95"
          >
            <RefreshCw className="h-3 w-3" />
            เปลี่ยนรถ
          </button>
        </header>

        {/* Live Energy Transfer Strip — DooEV mascot shooting energy-bolt into the EV */}
        <div className="px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            {/* Left: DooEV Mascot + Battery Spec */}
            <div className="flex items-center gap-2 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/dooev-mascot.png"
                alt="DooEV Mascot"
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                  <BatteryCharging className="h-3 w-3" />
                  {activeVehicle.effectiveBatteryKwh} kWh
                </span>
                <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  {stats.latestOdometerKm !== null
                    ? `ไมล์ ${formatInteger(stats.latestOdometerKm)}`
                    : "ยังไม่บันทึกไมล์"}
                </p>
              </div>
            </div>

            {/* Middle: Animated OCPP-Plankton energy bolt track */}
            <div className="relative flex-1 flex items-center">
              <div className="h-[2px] w-full rounded-full bg-emerald-500/25 dark:bg-emerald-400/25" />
              <span className="energy-bolt" />
            </div>

            {/* Right: Car visual */}
            <div
              key={activeVehicle.id}
              className="car-drive-in h-14 w-22 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeVehicle.imageUrl || "/cars/ev-suv-emerald.svg"}
                alt={`${activeVehicle.brand} ${activeVehicle.model}`}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {stats.avgCostPerKm !== null && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-border/80 bg-secondary/60 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">ค่าไฟเฉลี่ยคันนี้</span>
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {formatNumber(stats.avgCostPerKm)} ฿/กม.
                {stats.avgKmPerKwh
                  ? ` · ${formatNumber(stats.avgKmPerKwh)} กม./kWh`
                  : ""}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Main Calculator Card */}
      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
      >
        <header className="flex items-center justify-between border-b border-border/70 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-foreground">
            คำนวณค่าชาร์จ & เลขไมล์
          </h2>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 tabular-nums">
            +{estimate.percentDelta}% · {formatNumber(estimate.estimatedKwh)} kWh
          </span>
        </header>

        <div className="space-y-4 p-4">
          {/* Visual Battery Bar with OCPP-Plankton charging-stripes */}
          <div className="relative h-8 w-full overflow-hidden rounded-xl border border-border bg-secondary p-1">
            <div
              className="absolute inset-y-1 left-1 rounded-l-lg bg-slate-400/50 dark:bg-slate-600/60 transition-all duration-150"
              style={{ width: `calc(${startPercent}% - 4px)` }}
            />
            <div
              className="charging-stripes absolute inset-y-1 rounded-r-lg bg-emerald-500/25 border-r-2 border-emerald-500 transition-all duration-150"
              style={{
                left: `calc(${startPercent}% + 2px)`,
                width: `calc(${Math.max(0, targetPercent - startPercent)}% - 4px)`,
              }}
            />
            <div className="relative z-10 flex h-full items-center justify-between px-2.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
              <span>เริ่ม {startPercent}%</span>
              <span>เป้า {targetPercent}%</span>
            </div>
          </div>

          {/* Start & Target Sliders */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  % แบตก่อนเริ่มชาร์จ
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={startPercent}
                    onChange={(e) => handleStartChange(Number(e.target.value))}
                    className="h-7 w-14 rounded-md border border-input bg-card px-2 text-right font-mono text-xs font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
                  />
                  <span className="font-mono text-xs text-muted-foreground">
                    %
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={99}
                value={startPercent}
                onChange={(e) => handleStartChange(Number(e.target.value))}
                className="ev-slider w-full bg-secondary"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  % แบตที่ต้องการชาร์จถึง
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={targetPercent}
                    onChange={(e) => handleTargetChange(Number(e.target.value))}
                    className="h-7 w-14 rounded-md border border-input bg-card px-2 text-right font-mono text-xs font-semibold text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
                  />
                  <span className="font-mono text-xs text-muted-foreground">
                    %
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={targetPercent}
                onChange={(e) => handleTargetChange(Number(e.target.value))}
                className="ev-slider w-full bg-secondary"
              />
              <div className="flex gap-1.5 pt-0.5">
                {[80, 90, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleTargetChange(pct)}
                    className={`h-7 rounded-full border px-3 font-mono text-[11px] font-semibold transition active:scale-95 ${
                      targetPercent === pct
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                        : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Station Price per kWh */}
          <div className="space-y-2 border-t border-border/70 pt-3.5">
            <label className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-primary" />
              ราคาค่าไฟของสถานี (บาท/kWh)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                value={pricePerKwh}
                onChange={(e) => setPricePerKwh(e.target.value)}
                placeholder="7.50"
                className="h-10 w-full rounded-lg border border-input bg-card pl-3.5 pr-16 font-mono text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
                ฿/kWh
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {THAI_STATION_PRICE_PRESETS.map((preset) => {
                const active = Number(pricePerKwh) === preset.price;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setPricePerKwh(String(preset.price))}
                    className={`h-7 rounded-full border px-2.5 text-[11px] font-medium transition active:scale-95 ${
                      active
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                        : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
                    }`}
                  >
                    {preset.label}{" "}
                    <span className="font-mono">{preset.price}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Odometer Input */}
          <div className="space-y-1.5 border-t border-border/70 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                <Gauge className="h-3.5 w-3.5 text-primary" />
                เลขไมล์รถปัจจุบัน (กม.)
              </label>
              {distancePreview !== null && (
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300 tabular-nums">
                  +{formatInteger(distancePreview)} กม.
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type="number"
                step="1"
                min="0"
                required
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                placeholder={
                  stats.latestOdometerKm
                    ? `ไมล์ก่อนหน้า ${formatInteger(stats.latestOdometerKm)}`
                    : "เช่น 15420"
                }
                className="h-10 w-full rounded-lg border border-input bg-card pl-3.5 pr-12 font-mono text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                กม.
              </span>
            </div>
          </div>

          {/* Optional Station Name */}
          <div className="space-y-1">
            <label className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              สถานีชาร์จ (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={stationName}
              onChange={(e) => setStationName(e.target.value)}
              placeholder="เช่น PTT EV Station พระราม 2, ชาร์จที่บ้าน"
              className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Live Estimate Output — OCPP-Plankton charging-slot glow */}
          <div className="charging-slot relative overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-400/30 dark:bg-emerald-950/20">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  ประมาณการค่าชาร์จ
                </p>
                <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  ฿{formatThb(estimate.estimatedCostThb)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-muted-foreground">
                  พลังงานที่ต้องเติม
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatNumber(estimate.estimatedKwh)} kWh
                </p>
                <p className="text-[10px] text-muted-foreground">
                  ยังไม่รวม loss ~5–8%
                </p>
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

          {/* Primary CTA — Apple Blue with subtle shine sweep */}
          <button
            type="submit"
            disabled={submitting}
            className="relative overflow-hidden w-full flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
          >
            <span className="shine-overlay pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <span className="relative z-10 flex items-center gap-2">
              {submitting ? (
                "กำลังบันทึกและส่งข้อความ LINE..."
              ) : (
                <>
                  <span>บันทึกและส่ง LINE ถามยอดจ่ายจริง</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
