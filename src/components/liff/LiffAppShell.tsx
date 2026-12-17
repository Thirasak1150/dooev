"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BatteryCharging,
  Car,
  History,
  Loader2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { initLiffIdentity, type LiffIdentity } from "@/lib/liff-client";
import type {
  CarModel,
  ChargingSession,
  UserVehicle,
  VehicleStats,
} from "@/lib/types";
import { ActualCostModal } from "./ActualCostModal";
import { CarSelector } from "./CarSelector";
import { ChargeCalculator } from "./ChargeCalculator";
import { HistoryView } from "./HistoryView";
import { LineFollowupToast } from "./LineFollowupToast";

type TabKey = "calculate" | "history" | "cars";

const EMPTY_STATS: VehicleStats = {
  totalSessions: 0,
  completedSessions: 0,
  pendingSessions: 0,
  totalEstimatedCostThb: 0,
  totalActualCostThb: 0,
  totalActualKwh: 0,
  totalDistanceKm: 0,
  avgCostPerKm: null,
  avgKmPerKwh: null,
  latestOdometerKm: null,
};

export function LiffAppShell() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [identity, setIdentity] = useState<LiffIdentity | null>(null);
  const [carModels, setCarModels] = useState<CarModel[]>([]);
  const [userVehicles, setUserVehicles] = useState<UserVehicle[]>([]);
  const [activeVehicle, setActiveVehicle] = useState<UserVehicle | null>(null);
  const [sessions, setSessions] = useState<ChargingSession[]>([]);
  const [stats, setStats] = useState<VehicleStats>(EMPTY_STATS);
  const [activeTab, setActiveTab] = useState<TabKey>("calculate");
  const [modalSession, setModalSession] = useState<ChargingSession | null>(null);
  const [followupBanner, setFollowupBanner] = useState<{
    session: ChargingSession;
    mode: "live" | "simulated";
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const [liffUser, carsRes] = await Promise.all([
          initLiffIdentity(),
          fetch("/api/cars").then((r) => r.json()),
        ]);

        if (cancelled) return;
        setIdentity(liffUser);
        setCarModels(carsRes.cars || []);

        const syncRes = await fetch("/api/users/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lineUserId: liffUser.lineUserId,
            displayName: liffUser.displayName,
            pictureUrl: liffUser.pictureUrl,
            statusMessage: liffUser.statusMessage,
          }),
        }).then((r) => r.json());

        if (cancelled) return;
        const vehicles: UserVehicle[] = syncRes.vehicles || [];
        const active: UserVehicle | null = syncRes.activeVehicle || null;
        const loadedSessions: ChargingSession[] = syncRes.sessions || [];

        setUserVehicles(vehicles);
        setActiveVehicle(active);
        setSessions(loadedSessions);
        setStats(syncRes.stats || EMPTY_STATS);

        if (!active) {
          setActiveTab("cars");
        }

        // Check deep link from LINE Flex Message: ?action=actual&sessionId=...
        const deepSessionId = searchParams.get("sessionId");
        if (deepSessionId) {
          const found = loadedSessions.find((s) => s.id === deepSessionId);
          if (found) {
            setModalSession(found);
          } else {
            const singleRes = await fetch(
              `/api/sessions/${encodeURIComponent(deepSessionId)}`
            );
            if (singleRes.ok) {
              const singleData = await singleRes.json();
              if (singleData.session && !cancelled) {
                setModalSession(singleData.session);
              }
            }
          }
        }
      } catch (err) {
        console.error("Failed to boot LIFF app:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  async function handleAddVehicle(payload: {
    carModelId: string;
    nickname?: string;
    licensePlate?: string;
  }) {
    if (!identity) return;
    const res = await fetch("/api/users/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lineUserId: identity.lineUserId,
        displayName: identity.displayName,
        ...payload,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "ไม่สามารถบันทึกรถได้");
    }
    setUserVehicles(data.vehicles || []);
    setActiveVehicle(data.vehicle || null);
    setSessions(data.sessions || []);
    setStats(data.stats || EMPTY_STATS);
    setActiveTab("calculate");
    showToast("เลือกรุ่นรถ EV เรียบร้อยแล้ว!");
  }

  async function handleSwitchVehicle(vehicleId: string) {
    if (!identity) return;
    const res = await fetch("/api/users/vehicles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lineUserId: identity.lineUserId,
        vehicleId,
      }),
    });
    const data = await res.json();
    if (!res.ok) return;
    setUserVehicles(data.vehicles || []);
    setActiveVehicle(data.activeVehicle || null);
    setSessions(data.sessions || []);
    setStats(data.stats || EMPTY_STATS);
    setActiveTab("calculate");
    showToast("สลับรถที่ใช้งานเรียบร้อย");
  }

  async function handleCreateSession(payload: {
    startPercent: number;
    targetPercent: number;
    pricePerKwh: number;
    odometerKm: number;
    stationName?: string;
  }) {
    if (!identity || !activeVehicle) return;
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lineUserId: identity.lineUserId,
        userVehicleId: activeVehicle.id,
        ...payload,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "ไม่สามารถบันทึกการชาร์จได้");
    }
    setSessions(data.sessions || []);
    setStats(data.stats || EMPTY_STATS);
    if (data.session) {
      setFollowupBanner({
        session: data.session,
        mode: data.lineNotification?.mode || "simulated",
      });
    }
    showToast("บันทึกแผนการชาร์จและส่งข้อความ LINE แล้ว!");
  }

  async function handleRecordActualCost(
    sessionId: string,
    payload: { actualCostThb: number; actualKwh?: number | null; note?: string }
  ) {
    if (!identity) return;
    const res = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}/actual`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lineUserId: identity.lineUserId,
          ...payload,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "ไม่สามารถบันทึกยอดจ่ายจริงได้");
    }
    setSessions(data.sessions || []);
    setStats(data.stats || EMPTY_STATS);
    if (followupBanner?.session.id === sessionId) {
      setFollowupBanner(null);
    }
    showToast("บันทึกยอดจ่ายจริงและคำนวณ บาท/กม. เรียบร้อย!");
  }

  async function handleDeleteSession(sessionId: string) {
    if (!identity) return;
    const res = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}?lineUserId=${encodeURIComponent(identity.lineUserId)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) return;
    setSessions(data.sessions || []);
    setStats(data.stats || EMPTY_STATS);
    showToast("ลบประวัติการชาร์จแล้ว");
  }

  const latestPendingSession =
    sessions.find((s) => s.status === "pending_actual") || null;

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30">
          <Zap className="h-7 w-7" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          กำลังเชื่อมต่อ LINE LIFF...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-extrabold tracking-tight text-slate-900">
                  EV Charge LIFF
                </h1>
                {identity?.isDemo && (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                    DEMO
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate max-w-[180px]">
                {identity?.displayName || "ผู้ใช้ EV"}
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            หลังบ้าน
          </Link>
        </div>
      </header>

      {/* Main Mobile Container */}
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
        {/* Toast feedback */}
        {toastMessage && (
          <div className="rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-lg">
            {toastMessage}
          </div>
        )}

        {/* Interactive LINE Follow-up Notification Card */}
        {followupBanner && (
          <LineFollowupToast
            session={followupBanner.session}
            mode={followupBanner.mode}
            onClose={() => setFollowupBanner(null)}
            onOpenActualModal={(s) => setModalSession(s)}
            onQuickReplyActual={async (id, cost) => {
              await handleRecordActualCost(id, { actualCostThb: cost });
            }}
          />
        )}

        {/* Views */}
        {!activeVehicle || activeTab === "cars" ? (
          <CarSelector
            carModels={carModels}
            userVehicles={userVehicles}
            activeVehicle={activeVehicle}
            isOnboarding={!activeVehicle}
            onAddVehicle={handleAddVehicle}
            onSwitchVehicle={handleSwitchVehicle}
          />
        ) : activeTab === "calculate" ? (
          <ChargeCalculator
            activeVehicle={activeVehicle}
            stats={stats}
            pendingSession={
              followupBanner ? null : latestPendingSession
            }
            onSwitchCarClick={() => setActiveTab("cars")}
            onOpenActualModal={(s) => setModalSession(s)}
            onCreateSession={handleCreateSession}
          />
        ) : (
          <HistoryView
            activeVehicle={activeVehicle}
            sessions={sessions}
            stats={stats}
            onOpenActualModal={(s) => setModalSession(s)}
            onDeleteSession={handleDeleteSession}
          />
        )}
      </main>

      {/* Bottom Tab Navigation */}
      {activeVehicle && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-2">
            <button
              type="button"
              onClick={() => setActiveTab("calculate")}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                activeTab === "calculate"
                  ? "text-emerald-600"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <BatteryCharging className="h-5 w-5" />
              คำนวณชาร์จ
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                activeTab === "history"
                  ? "text-emerald-600"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <History className="h-5 w-5" />
              ประวัติชาร์จ
              {stats.pendingSessions > 0 && (
                <span className="absolute right-6 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-white">
                  {stats.pendingSessions}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("cars")}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                activeTab === "cars"
                  ? "text-emerald-600"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Car className="h-5 w-5" />
              รถของฉัน
            </button>
          </div>
        </nav>
      )}

      {/* Actual Cost Recording Modal */}
      {modalSession && (
        <ActualCostModal
          key={modalSession.id}
          session={modalSession}
          onClose={() => setModalSession(null)}
          onSubmit={handleRecordActualCost}
        />
      )}
    </div>
  );
}
