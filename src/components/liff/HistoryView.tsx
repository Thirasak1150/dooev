"use client";

import {
  BatteryCharging,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Gauge,
  MapPin,
  Route,
  Trash2,
  Zap,
} from "lucide-react";
import { formatInteger, formatNumber, formatThb } from "@/lib/ev-calc";
import type { ChargingSession, UserVehicle, VehicleStats } from "@/lib/types";

interface HistoryViewProps {
  activeVehicle: UserVehicle | null;
  sessions: ChargingSession[];
  stats: VehicleStats;
  onOpenActualModal: (session: ChargingSession) => void;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

function formatThaiDateTime(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function HistoryView({
  activeVehicle,
  sessions,
  stats,
  onOpenActualModal,
  onDeleteSession,
}: HistoryViewProps) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            ประวัติการชาร์จ & สถิติรถ
          </h2>
          {activeVehicle && (
            <p className="text-xs text-muted-foreground">
              {activeVehicle.brand} {activeVehicle.model} ·{" "}
              <span className="font-mono">{activeVehicle.effectiveBatteryKwh} kWh</span>
            </p>
          )}
        </div>
        <span className="rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-xs font-medium text-muted-foreground">
          {sessions.length} รอบ
        </span>
      </div>

      {/* KPI Summary Grid — OCPP-Plankton minimal stat cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 shadow-xs dark:border-emerald-400/30 dark:bg-emerald-950/20">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <Gauge className="h-3.5 w-3.5" />
            ค่าไฟเฉลี่ย
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {stats.avgCostPerKm !== null ? (
              <>
                {formatNumber(stats.avgCostPerKm)}
                <span className="ml-1 text-xs font-medium text-muted-foreground">
                  ฿/กม.
                </span>
              </>
            ) : (
              <span className="text-xs font-medium text-muted-foreground">
                รอชาร์จ 2 รอบ
              </span>
            )}
          </p>
          {stats.avgKmPerKwh !== null && (
            <p className="mt-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-300 tabular-nums">
              {formatNumber(stats.avgKmPerKwh)} กม./kWh
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <Coins className="h-3.5 w-3.5 text-primary" />
            ยอดจ่ายจริงรวม
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
            ฿{formatThb(stats.totalActualCostThb)}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            ครบ {stats.completedSessions}/{stats.totalSessions} รอบ
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <Zap className="h-3.5 w-3.5 text-emerald-500" />
            ไฟที่ใช้จริง
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-foreground tabular-nums">
            {formatNumber(stats.totalActualKwh)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">
              kWh
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <Route className="h-3.5 w-3.5 text-primary" />
            ระยะทางสะสม
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-foreground tabular-nums">
            {formatInteger(stats.totalDistanceKm)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">
              กม.
            </span>
          </p>
        </div>
      </div>

      {/* Session List */}
      {sessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-input bg-card p-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dooev-mascot.png"
            alt="DooEV Mascot"
            className="mx-auto h-20 w-20 object-contain"
          />
          <p className="mt-2.5 text-sm font-semibold text-foreground">
            ยังไม่มีประวัติการชาร์จ
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            ไปที่แท็บ &quot;คำนวณชาร์จ&quot; เพื่อบันทึกการชาร์จและเลขไมล์รอบแรกกับ DooEV ได้เลย
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const isPending = s.status === "pending_actual";
            return (
              <section
                key={s.id}
                className={`overflow-hidden rounded-2xl border bg-card shadow-xs transition ${
                  isPending
                    ? "border-amber-300 dark:border-amber-400/40"
                    : "border-border"
                }`}
              >
                <header className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span>{formatThaiDateTime(s.createdAt)}</span>
                    </div>
                    {s.stationName && (
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-foreground">
                        <MapPin className="h-3 w-3 shrink-0 text-primary" />
                        {s.stationName}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPending ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
                        <Clock className="h-3 w-3" />
                        รอยอดจริง
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        ครบแล้ว
                      </span>
                    )}
                    <button
                      type="button"
                      title="ลบรายการนี้"
                      onClick={() => {
                        if (
                          window.confirm(
                            "ต้องการลบประวัติการชาร์จรายการนี้ใช่หรือไม่?"
                          )
                        ) {
                          onDeleteSession(s.id);
                        }
                      }}
                      className="rounded-md p-1 text-muted-foreground transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </header>

                <div className="p-4 space-y-3">
                  {/* Battery & Odometer Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-0.5 font-semibold text-foreground tabular-nums">
                      <BatteryCharging className="h-3 w-3 text-emerald-500" />
                      {s.startPercent}% → {s.targetPercent}%
                    </span>
                    <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-muted-foreground tabular-nums">
                      {s.pricePerKwh} ฿/kWh
                    </span>
                    <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300 tabular-nums">
                      ไมล์ {formatInteger(s.odometerKm)}
                      {s.distanceSincePrevKm !== null
                        ? ` (+${formatInteger(s.distanceSincePrevKm)} กม.)`
                        : ""}
                    </span>
                  </div>

                  {/* Cost comparison grid */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/80 bg-secondary/50 p-2.5 text-center">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        ประมาณการ
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                        ฿{formatThb(s.estimatedCostThb)}
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {formatNumber(s.estimatedKwh)} kWh
                      </p>
                    </div>
                    <div className="border-x border-border/80">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        จ่ายจริง
                      </p>
                      {s.actualCostThb !== null ? (
                        <>
                          <p className="mt-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            ฿{formatThb(s.actualCostThb)}
                          </p>
                          <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatNumber(s.actualKwh)} kWh
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
                          รอระบุ
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        เฉลี่ย ฿/กม.
                      </p>
                      {s.costPerKm !== null ? (
                        <>
                          <p className="mt-0.5 font-mono text-xs font-bold text-primary tabular-nums">
                            {formatNumber(s.costPerKm)} ฿
                          </p>
                          {s.kmPerKwh !== null && (
                            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                              {formatNumber(s.kmPerKwh)} กม./kWh
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {s.distanceSincePrevKm === null ? "รอบแรก" : "-"}
                        </p>
                      )}
                    </div>
                  </div>

                  {s.note && (
                    <p className="text-xs text-muted-foreground">
                      หมายเหตุ: {s.note}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenActualModal(s)}
                    className={`h-9 w-full rounded-full text-xs font-semibold transition active:scale-[0.99] ${
                      isPending
                        ? "bg-primary text-primary-foreground hover:opacity-95"
                        : "border border-border bg-card text-foreground hover:bg-secondary"
                    }`}
                  >
                    {isPending
                      ? "กรอกราคาที่จ่ายจริง (คำนวณ kWh และ ฿/กม.)"
                      : "แก้ไขราคาที่จ่ายจริง"}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
