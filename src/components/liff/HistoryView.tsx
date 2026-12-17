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
          <h2 className="text-base font-bold text-slate-900">
            ประวัติการชาร์จ & สถิติรถ
          </h2>
          {activeVehicle && (
            <p className="text-xs text-slate-500">
              {activeVehicle.brand} {activeVehicle.model} (
              {activeVehicle.effectiveBatteryKwh} kWh)
            </p>
          )}
        </div>
        <span className="rounded-full bg-slate-200/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {sessions.length} ครั้ง
        </span>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-3.5 text-white shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-100">
            <Gauge className="h-3.5 w-3.5" />
            ค่าไฟเฉลี่ยต่อกม.
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight">
            {stats.avgCostPerKm !== null ? (
              <>
                {formatNumber(stats.avgCostPerKm)}{" "}
                <span className="text-xs font-medium text-emerald-100">
                  ฿/กม.
                </span>
              </>
            ) : (
              <span className="text-sm font-medium text-emerald-100">
                รอชาร์จ 2 รอบขึ้นไป
              </span>
            )}
          </p>
          {stats.avgKmPerKwh !== null && (
            <p className="mt-0.5 text-[11px] text-emerald-100/90">
              เฉลี่ย {formatNumber(stats.avgKmPerKwh)} กม./kWh
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Coins className="h-3.5 w-3.5 text-amber-500" />
            ยอดจ่ายจริงสะสม
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            ฿{formatThb(stats.totalActualCostThb)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            บันทึกครบ {stats.completedSessions} / {stats.totalSessions} ครั้ง
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Zap className="h-3.5 w-3.5 text-emerald-600" />
            พลังงานที่ใช้จริงรวม
          </div>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {formatNumber(stats.totalActualKwh)}{" "}
            <span className="text-xs font-semibold text-slate-500">kWh</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Route className="h-3.5 w-3.5 text-sky-600" />
            ระยะทางที่เก็บสถิติ
          </div>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {formatInteger(stats.totalDistanceKm)}{" "}
            <span className="text-xs font-semibold text-slate-500">กม.</span>
          </p>
        </div>
      </div>

      {/* Session List */}
      {sessions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <BatteryCharging className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-700">
            ยังไม่มีประวัติการชาร์จ
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ไปที่แท็บ &quot;คำนวณชาร์จ&quot; เพื่อคำนวณค่าไฟและบันทึกเลขไมล์รอบแรกได้เลย
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const isPending = s.status === "pending_actual";
            return (
              <div
                key={s.id}
                className={`rounded-2xl border bg-white p-4 shadow-xs transition ${
                  isPending
                    ? "border-amber-300 ring-1 ring-amber-200/70"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatThaiDateTime(s.createdAt)}
                    </div>
                    {s.stationName && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {s.stationName}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isPending ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        <Clock className="h-3 w-3" />
                        รอใส่ยอดจริง
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        บันทึกครบ
                      </span>
                    )}
                    <button
                      type="button"
                      title="ลบรายการนี้"
                      onClick={() => {
                        if (window.confirm("ต้องการลบประวัติการชาร์จรายการนี้ใช่หรือไม่?")) {
                          onDeleteSession(s.id);
                        }
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Battery & Odometer row */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-800">
                    🔋 {s.startPercent}% → {s.targetPercent}%
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                    {s.pricePerKwh} ฿/kWh
                  </span>
                  <span className="rounded-lg bg-sky-50 px-2.5 py-1 font-semibold text-sky-800">
                    ไมล์ {formatInteger(s.odometerKm)} กม.
                    {s.distanceSincePrevKm !== null && (
                      <span className="ml-1 text-sky-600">
                        (+{formatInteger(s.distanceSincePrevKm)})
                      </span>
                    )}
                  </span>
                </div>

                {/* Cost comparison grid */}
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
                  <div>
                    <p className="text-[10px] text-slate-500">ประมาณการ</p>
                    <p className="text-xs font-bold text-slate-700">
                      ฿{formatThb(s.estimatedCostThb)}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatNumber(s.estimatedKwh)} kWh
                    </p>
                  </div>
                  <div className="border-x border-slate-200/80">
                    <p className="text-[10px] text-slate-500">จ่ายจริง</p>
                    {s.actualCostThb !== null ? (
                      <>
                        <p className="text-xs font-extrabold text-emerald-700">
                          ฿{formatThb(s.actualCostThb)}
                        </p>
                        <p className="text-[10px] text-emerald-600 font-medium">
                          {formatNumber(s.actualKwh)} kWh
                        </p>
                      </>
                    ) : (
                      <p className="text-xs font-bold text-amber-600">
                        ยังไม่ระบุ
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">เฉลี่ย ฿/กม.</p>
                    {s.costPerKm !== null ? (
                      <>
                        <p className="text-xs font-extrabold text-sky-700">
                          {formatNumber(s.costPerKm)} ฿
                        </p>
                        {s.kmPerKwh !== null && (
                          <p className="text-[10px] text-slate-400">
                            {formatNumber(s.kmPerKwh)} กม./kWh
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] font-medium text-slate-400">
                        {s.distanceSincePrevKm === null ? "รอบแรก" : "-"}
                      </p>
                    )}
                  </div>
                </div>

                {s.note && (
                  <p className="mt-2 text-xs text-slate-500 italic">
                    หมายเหตุ: {s.note}
                  </p>
                )}

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => onOpenActualModal(s)}
                    className={`w-full rounded-xl py-2 text-xs font-bold transition ${
                      isPending
                        ? "bg-[#00B900] text-white shadow-sm hover:bg-[#00a000]"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {isPending
                      ? "กรอกราคาที่จ่ายจริง (คำนวณ kWh และ ฿/กม.)"
                      : "แก้ไขราคาที่จ่ายจริง"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
