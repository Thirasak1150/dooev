"use client";

import { useEffect, useState } from "react";
import {
  BatteryCharging,
  Car,
  CheckCircle2,
  Clock,
  Loader2,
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
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {data?.user.displayName || "รายละเอียดลูกค้า"}
              </h3>
              <p className="text-xs font-mono text-slate-500">{lineUserId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-20 text-sm text-slate-500 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              กำลังโหลดข้อมูลลูกค้า...
            </div>
          ) : (
            <>
              {/* Stats Summary */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">รอบชาร์จ</p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900">
                    {data.stats.totalSessions}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">ยอดจ่ายจริงรวม</p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-700">
                    ฿{formatThb(data.stats.totalActualCostThb)}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">ไฟใช้จริงรวม</p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900">
                    {formatNumber(data.stats.totalActualKwh)} kWh
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">เฉลี่ย ฿/กม.</p>
                  <p className="mt-1 text-lg font-extrabold text-sky-700">
                    {data.stats.avgCostPerKm !== null
                      ? `${formatNumber(data.stats.avgCostPerKm)} ฿`
                      : "-"}
                  </p>
                </div>
              </div>

              {/* Vehicles */}
              <div>
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 mb-2.5">
                  <Car className="h-4 w-4 text-emerald-600" />
                  รถ EV ที่ลงทะเบียน ({data.vehicles.length})
                </h4>
                {data.vehicles.length === 0 ? (
                  <p className="text-xs text-slate-400">ยังไม่ได้เลือกรุ่นรถ</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {data.vehicles.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={v.imageUrl || "/cars/ev-suv-emerald.svg"}
                          alt={v.model}
                          className="h-12 w-18 rounded-xl object-cover bg-slate-100"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {v.brand} {v.model}
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1">
                            <BatteryCharging className="h-3 w-3 text-emerald-600" />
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
                <h4 className="text-sm font-bold text-slate-800 mb-2.5">
                  ประวัติการชาร์จ ({data.sessions.length})
                </h4>
                {data.sessions.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    ยังไม่มีรายการชาร์จของลูกค้ารายนี้
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.sessions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-2xl border border-slate-200 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800">
                            {s.carBrand} {s.carModel} ({s.startPercent}% →{" "}
                            {s.targetPercent}%)
                          </span>
                          {s.status === "completed" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              บันทึกครบ
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <Clock className="h-3 w-3" />
                              รอใส่ยอดจริง
                            </span>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-slate-600 sm:grid-cols-4">
                          <div>
                            <span className="text-slate-400 block text-[10px]">
                              ประมาณการ
                            </span>
                            ฿{formatThb(s.estimatedCostThb)} (
                            {formatNumber(s.estimatedKwh)} kWh)
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">
                              จ่ายจริง
                            </span>
                            {s.actualCostThb !== null
                              ? `฿${formatThb(s.actualCostThb)} (${formatNumber(s.actualKwh)} kWh)`
                              : "-"}
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">
                              เลขไมล์
                            </span>
                            {formatInteger(s.odometerKm)} กม.
                            {s.distanceSincePrevKm !== null
                              ? ` (+${formatInteger(s.distanceSincePrevKm)})`
                              : ""}
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">
                              เฉลี่ย ฿/กม.
                            </span>
                            <strong className="text-sky-700">
                              {s.costPerKm !== null
                                ? `${formatNumber(s.costPerKm)} ฿/กม.`
                                : "-"}
                            </strong>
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
