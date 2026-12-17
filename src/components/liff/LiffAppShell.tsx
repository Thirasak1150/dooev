"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BatteryCharging,
  Car,
  History,
  MessageCircle,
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
import { LineLiffGate } from "./LineLiffGate";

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
  const [allowBrowserPreview, setAllowBrowserPreview] = useState(
    () => searchParams.get("preview") === "1" || Boolean(searchParams.get("sessionId"))
  );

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
    showToast("เลือกรุ่นรถ EV เรียบร้อยแล้ว");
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
    showToast("บันทึกแผนการชาร์จและส่งข้อความ LINE แล้ว");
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
    showToast("บันทึกยอดจ่ายจริงและคำนวณ บาท/กม. เรียบร้อย");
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/dooev-mascot.png"
          alt="DooEV Mascot"
          className="h-24 w-24 object-contain animate-bounce"
        />
        <div className="mt-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-border border-t-emerald-500" />
          กำลังเชื่อมต่อ DooEV...
        </div>
      </div>
    );
  }

  if (!identity?.isInClient && !allowBrowserPreview) {
    return <LineLiffGate onEnterPreview={() => setAllowBrowserPreview(true)} />;
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Banner when previewing outside LINE app */}
      {!identity?.isInClient && (
        <div className="border-b border-emerald-200 bg-[#f0fdf4] px-4 py-2 text-center">
          <div className="mx-auto flex max-w-md items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-1.5 font-medium text-emerald-800 truncate">
              <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#06C755]" />
              โหมดตัวอย่าง — แนะนำเปิดใช้งานจริงผ่าน LINE LIFF
            </span>
            <button
              type="button"
              onClick={() => setAllowBrowserPreview(false)}
              className="shrink-0 rounded-full bg-[#06C755] px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#05b34c]"
            >
              เปิดใน LINE
            </button>
          </div>
        </div>
      )}

      {/* Frosted glass navbar — Apple / OCPP-Plankton style */}
      <header className="sticky top-0 z-30 border-b border-black/[.08] bg-[rgba(251,251,253,.82)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-[rgba(15,15,19,.82)]">
        <div className="mx-auto flex h-12 max-w-md items-center justify-between px-4">
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/" className="flex items-center gap-2 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/dooev-icon.png"
                alt="DooEV"
                className="h-8 w-8 shrink-0 rounded-full border border-border bg-white object-contain p-0.5 dark:bg-card"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-bold tracking-tight text-foreground">
                    Doo<span className="text-emerald-600 dark:text-emerald-400">EV</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.2 text-[10px] font-medium ${
                      identity?.isDemo
                        ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        identity?.isDemo ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                    />
                    {identity?.isDemo ? "Demo" : "LIFF"}
                  </span>
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="max-w-[130px] truncate rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              {identity?.displayName || "ผู้ใช้ EV"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Mobile Container */}
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
        {/* Compact Segmented Top Switcher (visible on desktop/tablet or as clean context bar) */}
        {activeVehicle && (
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-xs">
            {(
              [
                ["calculate", "คำนวณชาร์จ", BatteryCharging],
                ["history", "ประวัติชาร์จ", History],
                ["cars", "รถของฉัน", Car],
              ] as const
            ).map(([key, label, Icon]) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`relative flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? "bg-slate-900 text-white shadow-xs dark:bg-primary dark:text-white"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {key === "history" && stats.pendingSessions > 0 && (
                    <span
                      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold ${
                        isActive
                          ? "bg-amber-400 text-slate-950"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      }`}
                    >
                      {stats.pendingSessions}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Toast feedback */}
        {toastMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-center text-xs font-medium text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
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
            pendingSession={followupBanner ? null : latestPendingSession}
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

      {/* Frosted Bottom Navigation Bar for easy one-handed LINE LIFF usage */}
      {activeVehicle && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[.08] bg-[rgba(251,251,253,.88)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-[rgba(15,15,19,.88)]">
          <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("calculate")}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium transition ${
                activeTab === "calculate"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BatteryCharging className="h-4.5 w-4.5" />
              <span>คำนวณ</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium transition ${
                activeTab === "history"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <History className="h-4.5 w-4.5" />
              <span>ประวัติ</span>
              {stats.pendingSessions > 0 && (
                <span className="absolute right-8 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold text-white">
                  {stats.pendingSessions}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("cars")}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium transition ${
                activeTab === "cars"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Car className="h-4.5 w-4.5" />
              <span>รถของฉัน</span>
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
