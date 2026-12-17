"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Gauge, Zap } from "lucide-react";
import {
  calculateChargeEstimate,
  formatNumber,
  formatThb,
  THAI_STATION_PRICE_PRESETS,
} from "@/lib/ev-calc";
import { getLineConfigPublic } from "@/lib/line-links";
import type { CarModel } from "@/lib/types";

interface MiniCalculatorProps {
  cars: CarModel[];
}

export function MiniCalculator({ cars }: MiniCalculatorProps) {
  const featuredCars = useMemo(() => cars.slice(0, 8), [cars]);
  const [selectedCarId, setSelectedCarId] = useState(
    featuredCars[0]?.id || ""
  );
  const [startPercent, setStartPercent] = useState(20);
  const [targetPercent, setTargetPercent] = useState(80);
  const [pricePerKwh, setPricePerKwh] = useState(7.5);

  const selectedCar =
    featuredCars.find((c) => c.id === selectedCarId) || featuredCars[0];

  const batteryKwh = selectedCar?.batteryKwh ?? 60.48;
  const estimate = useMemo(
    () =>
      calculateChargeEstimate({
        batteryKwh,
        startPercent,
        targetPercent,
        pricePerKwh,
      }),
    [batteryKwh, startPercent, targetPercent, pricePerKwh]
  );

  // Estimated cost per km using car's standard range if available
  const estCostPerKm = useMemo(() => {
    if (!selectedCar?.rangeKm || selectedCar.rangeKm <= 0) return null;
    const estRangeAdded = (selectedCar.rangeKm * estimate.percentDelta) / 100;
    if (estRangeAdded <= 0) return null;
    return estimate.estimatedCostThb / estRangeAdded;
  }, [selectedCar, estimate]);

  return (
    <div className="overflow-hidden rounded-[28px] border border-black/[.07] bg-card shadow-[0_12px_40px_rgba(0,0,0,.06)] dark:border-white/10 dark:shadow-[0_12px_40px_rgba(0,0,0,.45)]">
      {/* Top car selector pills */}
      <div className="border-b border-border px-5 py-4 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            1. เลือกรุ่นรถ EV เพื่อลองคำนวณ
          </span>
          <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300">
            ดึงจากคลังรถจริง {cars.length} รุ่น
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {featuredCars.map((car) => {
            const active = car.id === selectedCar?.id;
            return (
              <button
                key={car.id}
                type="button"
                onClick={() => setSelectedCarId(car.id)}
                className={`h-8 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition active:scale-95 ${
                  active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : "border-border bg-background text-muted-foreground hover:border-input hover:text-foreground"
                }`}
              >
                {car.brand} {car.model.split(" ").slice(0, 2).join(" ")}{" "}
                <span className="font-mono opacity-75">({car.batteryKwh})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main split interactive body */}
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
        {/* Left: Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* Selected car preview with live bolt */}
          {selectedCar && (
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/dooev-mascot.png"
                alt="DooEV Mascot"
                className="h-12 w-12 shrink-0 object-contain"
              />
              <div className="relative flex-1 flex items-center">
                <div className="h-[2px] w-full rounded-full bg-emerald-500/25" />
                <span className="energy-bolt" />
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-semibold text-foreground">
                    {selectedCar.brand} {selectedCar.model}
                  </p>
                  <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                    {selectedCar.batteryKwh} kWh
                    {selectedCar.rangeKm ? ` · ~${selectedCar.rangeKm} km` : ""}
                  </p>
                </div>
                <div
                  key={selectedCar.id}
                  className="car-drive-in h-13 w-22 overflow-hidden rounded-xl border border-border bg-card"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedCar.imageUrl || "/cars/ev-suv-emerald.svg"}
                    alt={selectedCar.model}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Battery range bar */}
          <div className="space-y-3">
            <div className="relative h-8 w-full overflow-hidden rounded-xl border border-border bg-secondary p-1">
              <div
                className="absolute inset-y-1 left-1 rounded-l-lg bg-slate-400/50 dark:bg-slate-600/60 transition-all"
                style={{ width: `calc(${startPercent}% - 4px)` }}
              />
              <div
                className="charging-stripes absolute inset-y-1 rounded-r-lg bg-emerald-500/25 border-r-2 border-emerald-500 transition-all"
                style={{
                  left: `calc(${startPercent}% + 2px)`,
                  width: `calc(${Math.max(0, targetPercent - startPercent)}% - 4px)`,
                }}
              />
              <div className="relative z-10 flex h-full items-center justify-between px-3 font-mono text-xs font-semibold text-foreground tabular-nums">
                <span>เริ่ม {startPercent}%</span>
                <span>+{estimate.percentDelta}%</span>
                <span>เป้า {targetPercent}%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">% แบตก่อนชาร์จ</span>
                  <span className="font-mono font-semibold text-foreground">
                    {startPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={95}
                  value={startPercent}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStartPercent(v);
                    if (targetPercent <= v) setTargetPercent(Math.min(100, v + 5));
                  }}
                  className="ev-slider w-full bg-secondary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">% แบตที่ต้องการ</span>
                  <span className="font-mono font-semibold text-primary">
                    {targetPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={targetPercent}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTargetPercent(v);
                    if (startPercent >= v) setStartPercent(Math.max(0, v - 5));
                  }}
                  className="ev-slider w-full bg-secondary"
                />
              </div>
            </div>
          </div>

          {/* Price presets */}
          <div className="space-y-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              ราคาค่าไฟของสถานี (บาท/kWh)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {THAI_STATION_PRICE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setPricePerKwh(p.price)}
                  className={`h-7 rounded-full border px-3 text-[11px] font-medium transition active:scale-95 ${
                    pricePerKwh === p.price
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                      : "border-border bg-background text-muted-foreground hover:border-input hover:text-foreground"
                  }`}
                >
                  {p.label} <span className="font-mono">{p.price}฿</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live Result Card */}
        <div className="lg:col-span-5">
          <div className="charging-slot rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-400/30 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                ประมาณการค่าชาร์จ
              </span>
              <span className="font-mono text-muted-foreground">
                {pricePerKwh} ฿/kWh
              </span>
            </div>

            <p className="mt-2 font-mono text-4xl font-bold tracking-tight text-foreground tabular-nums">
              ฿{formatThb(estimate.estimatedCostThb)}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-emerald-200/70 pt-4 dark:border-emerald-400/20">
              <div className="rounded-xl border border-border bg-card/90 p-2.5">
                <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                  <Zap className="h-3 w-3 text-emerald-500" />
                  พลังงานที่เติม
                </span>
                <p className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
                  {formatNumber(estimate.estimatedKwh)} kWh
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card/90 p-2.5">
                <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                  <Gauge className="h-3 w-3 text-primary" />
                  เฉลี่ยคร่าวๆ
                </span>
                <p className="mt-0.5 font-mono text-sm font-bold text-primary tabular-nums">
                  {estCostPerKm !== null
                    ? `~${formatNumber(estCostPerKm)} ฿/กม.`
                    : "-"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {(() => {
                const { primaryLineUrl } = getLineConfigPublic();
                const href = primaryLineUrl || "/liff";
                const isExternal = Boolean(primaryLineUrl);
                const cls =
                  "relative overflow-hidden flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#06C755] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#05b34c]";
                const inner = (
                  <>
                    <span className="shine-overlay pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                    <span className="relative z-10 flex items-center gap-1.5">
                      <MessageCircle className="h-4 w-4" />
                      บันทึกประวัติจริงผ่าน LINE LIFF
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </>
                );
                return isExternal ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cls}
                  >
                    {inner}
                  </a>
                ) : (
                  <Link href={href} className={cls}>
                    {inner}
                  </Link>
                );
              })()}
              <p className="text-center text-[11px] text-muted-foreground">
                เปิดผ่าน LINE เพื่อเก็บเลขไมล์ + รับข้อความถามยอดจ่ายจริงอัตโนมัติ
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
