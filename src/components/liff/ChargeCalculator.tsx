"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Calculator,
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
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-left shadow-xs transition hover:bg-amber-100/80"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-amber-950">
                มีรอบชาร์จรอใส่ราคาที่จ่ายจริง!
              </p>
              <p className="text-[11px] text-amber-800">
                {pendingSession.startPercent}% → {pendingSession.targetPercent}%
                (ประมาณ ฿{formatThb(pendingSession.estimatedCostThb)}) · แตะเพื่อกรอกยอดจริง
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white">
            กรอกยอด
          </span>
        </button>
      )}

      {/* Active Vehicle Hero Card */}
      <div className="overflow-hidden rounded-3xl bg-slate-900 text-white shadow-lg">
        <div className="flex items-center gap-3.5 p-4">
          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-800 ring-1 ring-white/15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeVehicle.imageUrl || "/cars/ev-suv-emerald.svg"}
              alt={`${activeVehicle.brand} ${activeVehicle.model}`}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                {activeVehicle.brand}
              </span>
              <button
                type="button"
                onClick={onSwitchCarClick}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 hover:bg-white/20"
              >
                <RefreshCw className="h-3 w-3" />
                เปลี่ยนรถ
              </button>
            </div>
            <h2 className="truncate text-base font-bold leading-snug">
              {activeVehicle.nickname ? `${activeVehicle.nickname} · ` : ""}
              {activeVehicle.model}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300">
                <BatteryCharging className="h-3.5 w-3.5" />
                {activeVehicle.effectiveBatteryKwh} kWh
              </span>
              {stats.latestOdometerKm !== null && (
                <span className="text-[11px] text-slate-400">
                  ไมล์ล่าสุด {formatInteger(stats.latestOdometerKm)} กม.
                </span>
              )}
            </div>
          </div>
        </div>
        {stats.avgCostPerKm !== null && (
          <div className="flex items-center justify-between border-t border-white/10 bg-white/5 px-4 py-2 text-xs">
            <span className="text-slate-300">ค่าไฟเฉลี่ยของรถคันนี้</span>
            <span className="font-bold text-emerald-300">
              {formatNumber(stats.avgCostPerKm)} บาท/กม.
              {stats.avgKmPerKwh ? ` (${formatNumber(stats.avgKmPerKwh)} กม./kWh)` : ""}
            </span>
          </div>
        )}
      </div>

      {/* Main Calculator Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        {/* Visual Battery Bar */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
            <span>ระดับแบตเตอรี่ที่จะชาร์จ</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
              เติมเพิ่ม +{estimate.percentDelta}% ({formatNumber(estimate.estimatedKwh)} kWh)
            </span>
          </div>

          <div className="relative h-7 w-full overflow-hidden rounded-xl bg-slate-100 p-1 ring-1 ring-inset ring-slate-200">
            {/* Existing battery level */}
            <div
              className="absolute inset-y-1 left-1 rounded-l-lg bg-slate-400/70 transition-all duration-150"
              style={{ width: `calc(${startPercent}% - 4px)` }}
            />
            {/* Added charge range */}
            <div
              className="absolute inset-y-1 rounded-r-lg bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
              style={{
                left: `calc(${startPercent}% + 2px)`,
                width: `calc(${Math.max(0, targetPercent - startPercent)}% - 4px)`,
              }}
            />
            <div className="relative z-10 flex h-full items-center justify-between px-2.5 text-[11px] font-bold">
              <span className="text-slate-900 drop-shadow-xs">
                เริ่ม {startPercent}%
              </span>
              <span className="text-slate-900 drop-shadow-xs">
                เป้า {targetPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Start & Target Sliders */}
        <div className="grid grid-cols-1 gap-3.5 pt-1">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                % แบตก่อนเริ่มชาร์จ
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={startPercent}
                  onChange={(e) => handleStartChange(Number(e.target.value))}
                  className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
                <span className="text-xs font-bold text-slate-500">%</span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={99}
              value={startPercent}
              onChange={(e) => handleStartChange(Number(e.target.value))}
              className="ev-slider w-full bg-slate-200"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                % แบตที่ต้องการชาร์จถึง
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={targetPercent}
                  onChange={(e) => handleTargetChange(Number(e.target.value))}
                  className="w-16 rounded-lg border border-emerald-300 bg-emerald-50/40 px-2 py-1 text-right text-sm font-bold text-emerald-800 focus:border-emerald-500 focus:outline-none"
                />
                <span className="text-xs font-bold text-slate-500">%</span>
              </div>
            </div>
            <input
              type="range"
              min={1}
              max={100}
              value={targetPercent}
              onChange={(e) => handleTargetChange(Number(e.target.value))}
              className="ev-slider w-full bg-emerald-100"
            />
            <div className="flex gap-1.5 pt-0.5">
              {[80, 90, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleTargetChange(pct)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    targetPercent === pct
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Station Price per kWh */}
        <div className="space-y-2 border-t border-slate-100 pt-3.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              ราคาค่าไฟของสถานี (บาท/หน่วย kWh)
            </label>
          </div>
          <div className="relative">
            <input
              type="number"
              step="0.01"
              min="0.1"
              required
              value={pricePerKwh}
              onChange={(e) => setPricePerKwh(e.target.value)}
              placeholder="เช่น 7.50"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-4 pr-20 text-base font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
              ฿ / kWh
            </span>
          </div>

          {/* Preset pills */}
          <div className="flex flex-wrap gap-1.5">
            {THAI_STATION_PRICE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPricePerKwh(String(preset.price))}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                  Number(pricePerKwh) === preset.price
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 font-bold"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {preset.label} ({preset.price})
              </button>
            ))}
          </div>
        </div>

        {/* Odometer Input */}
        <div className="space-y-1.5 border-t border-slate-100 pt-3.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5 text-sky-600" />
              เลขไมล์รถปัจจุบัน (กม.)
            </label>
            {distancePreview !== null && (
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                +{formatInteger(distancePreview)} กม. จากรอบก่อน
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
                  ? `เลขไมล์ก่อนหน้า ${formatInteger(stats.latestOdometerKm)}`
                  : "เช่น 15420"
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-4 pr-14 text-base font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
              กม.
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            บันทึกเลขไมล์ทุกครั้งที่ชาร์จ เพื่อให้ระบบคำนวณค่าไฟจริงต่อกิโลเมตร (บาท/กม.)
          </p>
        </div>

        {/* Optional Station Name */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            ชื่อสถานีชาร์จ (ไม่บังคับ)
          </label>
          <input
            type="text"
            value={stationName}
            onChange={(e) => setStationName(e.target.value)}
            placeholder="เช่น PTT EV Station สาขาพระราม 2, ชาร์จที่บ้าน"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* Live Estimate Result Box */}
        <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-emerald-100/60 p-4 border border-emerald-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                <Calculator className="h-3.5 w-3.5" />
                ประมาณการค่าชาร์จครั้งนี้
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-emerald-950">
                ฿{formatThb(estimate.estimatedCostThb)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-emerald-700">
                พลังงานที่ต้องเติม
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-900">
                {formatNumber(estimate.estimatedKwh)}{" "}
                <span className="text-xs font-semibold">kWh</span>
              </p>
              <p className="text-[10px] text-emerald-700/80">
                *ยังไม่รวมค่า loss ~5-8%
              </p>
            </div>
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#00B900] py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-[#00a000] active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? (
            "กำลังบันทึกและส่ง LINE แจ้งเตือน..."
          ) : (
            <>
              บันทึกการชาร์จ & ส่ง LINE ถามยอดจ่ายจริง
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
