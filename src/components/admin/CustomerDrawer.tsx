"use client";

import { useEffect, useState } from "react";
import {
  BatteryCharging,
  Car,
  CheckCircle2,
  Clock,
  User,
  X,
} from "lucide-react";
import { formatInteger, formatNumber, formatThb } from "@/lib/ev-calc";
import type {
  ChargingSession,
  UserProfile,
  UserVehicle,
  VehicleStats,
} from "@/lib/types";

interface CustomerDrawerProps {
  lineUserId: string | null;
  onClose: () => void;
}

interface CustomerDetailPayload {
  user: UserProfile;
  vehicles: UserVehicle[];
  sessions: ChargingSession[];
  stats: VehicleStats;
}

export function CustomerDrawer({ lineUserId, onClose }: CustomerDrawerProps) {
  const [data, setData] = useState<CustomerDetailPayload | null>(null);

  useEffect(() => {
    if (!lineUserId) return;
    let cancelled = false;
    fetch(`/api/admin/customers/${encodeURIComponent(lineUserId)}`)
      .then((r) => r.json())
      .then((d: CustomerDetailPayload) => {
        if (!cancelled) setData(d);
      });
    return () => {
      cancelled = true;
    };
  }, [lineUserId]);

  if (!lineUserId) return null;

  const isLoading = !data || data.user.lineUserId !== lineUserId;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-border bg-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-foreground">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-foreground">
                {data?.user.displayName || "รายละเอียดลูกค้า"}
              </h3>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {lineUserId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-border border-t-primary" />
            </div>
          ) : (
            <>
              {/* Stats Summary */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-secondary/50 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    รอบชาร์จ
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                    {data.stats.totalSessions}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/50 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    ยอดจ่ายจริงรวม
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    ฿{formatThb(data.stats.totalActualCostThb)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/50 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    ไฟใช้จริงรวม
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                    {formatNumber(data.stats.totalActualKwh)} kWh
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/50 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    เฉลี่ย ฿/กม.
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-primary tabular-nums">
                    {data.stats.avgCostPerKm !== null
                      ? `${formatNumber(data.stats.avgCostPerKm)} ฿`
                      : "-"}
                  </p>
                </div>
              </div>

              {/* Vehicles */}
              <div>
                <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Car className="h-3.5 w-3.5" />
                  รถ EV ที่ลงทะเบียน ({data.vehicles.length})
                </h4>
                {data.vehicles.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    ยังไม่ได้เลือกรุ่นรถ
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {data.vehicles.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-3"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={v.imageUrl || "/cars/ev-suv-emerald.svg"}
                          alt={v.model}
                          className="h-12 w-18 rounded-lg border border-border bg-card object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {v.brand} {v.model}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                            <BatteryCharging className="h-3 w-3 text-emerald-500" />
                            {v.effectiveBatteryKwh} kWh
                            {v.licensePlate ? ` · ${v.licensePlate}` : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Charging Sessions */}
              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  ประวัติการชาร์จ ({data.sessions.length})
                </h4>
                {data.sessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    ยังไม่มีรายการชาร์จของลูกค้ารายนี้
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.sessions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-border bg-secondary/30 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {s.carBrand} {s.carModel}{" "}
                            <span className="font-mono text-muted-foreground">
                              ({s.startPercent}%→{s.targetPercent}%)
                            </span>
                          </span>
                          {s.status === "completed" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.2 text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              ครบแล้ว
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.2 text-[10px] font-semibold text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
                              <Clock className="h-3 w-3" />
                              รอยอดจริง
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[11px] text-muted-foreground sm:grid-cols-4 tabular-nums">
                          <div>
                            <span className="block font-sans text-[10px]">
                              ประมาณการ
                            </span>
                            <span className="text-foreground">
                              ฿{formatThb(s.estimatedCostThb)}
                            </span>
                          </div>
                          <div>
                            <span className="block font-sans text-[10px]">
                              จ่ายจริง
                            </span>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                              {s.actualCostThb !== null
                                ? `฿${formatThb(s.actualCostThb)} (${formatNumber(s.actualKwh)} kWh)`
                                : "-"}
                            </span>
                          </div>
                          <div>
                            <span className="block font-sans text-[10px]">
                              เลขไมล์
                            </span>
                            <span className="text-foreground">
                              {formatInteger(s.odometerKm)}
                              {s.distanceSincePrevKm !== null
                                ? ` (+${formatInteger(s.distanceSincePrevKm)})`
                                : ""}
                            </span>
                          </div>
                          <div>
                            <span className="block font-sans text-[10px]">
                              เฉลี่ย ฿/กม.
                            </span>
                            <span className="font-semibold text-primary">
                              {s.costPerKm !== null
                                ? `${formatNumber(s.costPerKm)} ฿/กม.`
                                : "-"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
