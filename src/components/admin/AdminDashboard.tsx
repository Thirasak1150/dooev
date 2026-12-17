"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  Gauge,
  Lock,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Users,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatInteger, formatNumber, formatThb } from "@/lib/ev-calc";
import type {
  AdminCustomerSummary,
  CarModel,
  ChargingSession,
  LineMessageLog,
} from "@/lib/types";
import { CarCatalogManager } from "./CarCatalogManager";
import { CustomerDrawer } from "./CustomerDrawer";

interface AdminOverviewResponse {
  overview: {
    totalUsers: number;
    totalActiveCars: number;
    totalSessions: number;
    completedSessions: number;
    pendingSessions: number;
    totalActualCostThb: number;
    totalActualKwh: number;
    totalDistanceKm: number;
    avgCostPerKm: number | null;
  };
  customers: AdminCustomerSummary[];
  cars: CarModel[];
  recentSessions: ChargingSession[];
  lineLogs: LineMessageLog[];
  lineConfig: {
    hasLiffId: boolean;
    hasChannelToken: boolean;
    hasChannelSecret: boolean;
  };
}

type AdminTab = "customers" | "cars" | "sessions";

const AVATAR_GRADIENTS = [
  "from-sky-400 to-blue-600",
  "from-emerald-400 to-teal-600",
  "from-violet-400 to-purple-600",
  "from-amber-400 to-orange-500",
  "from-rose-400 to-pink-600",
  "from-cyan-400 to-sky-600",
] as const;

function avatarGradient(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

export function AdminDashboard() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("customers");
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );

  const fetchOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewResponse;
        setData(json);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        const authed = Boolean(d.authenticated);
        setAuthenticated(authed);
        if (authed) {
          fetchOverview();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [fetchOverview]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "เข้าสู่ระบบไม่สำเร็จ");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await fetchOverview();
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  }

  if (checkingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-border border-t-primary" />
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="fixed right-4 top-4">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/dooev-mascot.png"
              alt="DooEV Mascot"
              className="h-20 w-20 object-contain"
            />
            <h1 className="mt-2.5 text-lg font-bold tracking-tight text-foreground">
              Doo<span className="text-emerald-600 dark:text-emerald-400">EV</span> Admin
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              เข้าสู่ระบบหลังบ้านเพื่อจัดการรุ่นรถ EV และดูข้อมูลลูกค้า
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                รหัสผ่านแอดมิน
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ค่าเริ่มต้น: admin1234"
                  className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </label>

            {loginError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="h-10 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              {loggingIn ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบ"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/liff"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              กลับไปหน้า LINE LIFF ผู้ใช้งาน
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const filteredCustomers = (data?.customers || []).filter((c) => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.displayName.toLowerCase().includes(q) ||
      c.lineUserId.toLowerCase().includes(q) ||
      (c.activeCarLabel || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Frosted glass top navbar matching OCPP-Plankton */}
      <header className="sticky top-0 z-30 border-b border-black/[.08] bg-[rgba(251,251,253,.82)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-[rgba(15,15,19,.82)]">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/dooev-icon.png"
              alt="DooEV"
              className="h-8 w-8 rounded-full border border-border bg-white object-contain p-0.5 dark:bg-card"
            />
            <span className="text-sm font-bold tracking-tight text-foreground">
              Doo<span className="text-emerald-600 dark:text-emerald-400">EV</span>{" "}
              <span className="font-medium text-muted-foreground">Admin</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOverview}
              disabled={loadingData}
              className="inline-flex h-[30px] items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition hover:border-input hover:text-foreground"
            >
              <RefreshCw
                className={`h-3 w-3 ${loadingData ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">รีเฟรช</span>
            </button>
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex h-[30px] items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition hover:border-input hover:text-foreground"
            >
              หน้าแรก
            </Link>
            <Link
              href="/liff"
              className="inline-flex h-[30px] items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
            >
              เปิด LIFF
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="ออกจากระบบ"
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:border-red-300 hover:text-red-600 dark:hover:border-red-500/40 dark:hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-7 sm:px-6">
        {/* Page Heading + LINE Connection Pills */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              ระบบหลังบ้าน DooEV
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              จัดการรุ่นรถ EV อัปโหลดรูปภาพ ติดตามลูกค้า และตรวจสอบประวัติการชาร์จผ่าน LINE
            </p>
          </div>

          {data && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
                  data.lineConfig.hasLiffId
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    data.lineConfig.hasLiffId ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                LIFF: {data.lineConfig.hasLiffId ? "Live" : "Demo"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
                  data.lineConfig.hasChannelToken
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                Push API: {data.lineConfig.hasChannelToken ? "Ready" : "Simulated"}
              </span>
              <span className="rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                /api/line/webhook
              </span>
            </div>
          )}
        </div>

        {/* Stats overview — OCPP-Plankton admin card grid */}
        {data && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                ลูกค้าทั้งหมด
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
                {formatInteger(data.overview.totalUsers)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Car className="h-3.5 w-3.5" />
                รุ่นรถ EV
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
                {formatInteger(data.overview.totalActiveCars)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Zap className="h-3.5 w-3.5 text-emerald-500" />
                รอบชาร์จทั้งหมด
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
                {formatInteger(data.overview.totalSessions)}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                ครบ {data.overview.completedSessions} · รอยอด{" "}
                {data.overview.pendingSessions}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Coins className="h-3.5 w-3.5 text-primary" />
                ยอดจ่ายจริงรวม
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                ฿{formatThb(data.overview.totalActualCostThb)}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatNumber(data.overview.totalActualKwh)} kWh
              </p>
            </div>
            <div className="col-span-2 rounded-2xl border border-border bg-card p-4 shadow-xs lg:col-span-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Gauge className="h-3.5 w-3.5 text-primary" />
                เฉลี่ยทั้งระบบ
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-primary tabular-nums">
                {data.overview.avgCostPerKm !== null
                  ? `${formatNumber(data.overview.avgCostPerKm)} ฿`
                  : "-"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                รวม {formatInteger(data.overview.totalDistanceKm)} กม.
              </p>
            </div>
          </div>
        )}

        {/* Segmented Tab Control — OCPP-Plankton dashboard style */}
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1 shadow-xs">
          {(
            [
              ["customers", `ข้อมูลลูกค้า (${data?.customers.length || 0})`, Users],
              ["cars", `จัดการรุ่นรถ EV & รูป (${data?.cars.length || 0})`, Car],
              ["sessions", "ประวัติชาร์จ & LINE Logs", MessageSquare],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition ${
                  active
                    ? "bg-slate-900 text-white dark:bg-primary dark:text-white"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Customers */}
        {activeTab === "customers" && data && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="ค้นหาชื่อลูกค้า, LINE ID, รุ่นรถ..."
                className="h-9 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/50 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">ลูกค้า (LINE)</th>
                      <th className="px-4 py-3">รถ EV ที่ใช้งาน</th>
                      <th className="px-4 py-3 text-right">รอบชาร์จ</th>
                      <th className="px-4 py-3 text-right">ยอดจ่ายจริง</th>
                      <th className="px-4 py-3 text-right">พลังงาน (kWh)</th>
                      <th className="px-4 py-3 text-right">เฉลี่ย ฿/กม.</th>
                      <th className="px-4 py-3 text-right">รายละเอียด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-xs text-muted-foreground"
                        >
                          ยังไม่มีข้อมูลลูกค้าในระบบ — ลองเปิดหน้า LIFF แล้วเลือกรถและบันทึกการชาร์จดูได้เลย
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((c) => (
                        <tr
                          key={c.lineUserId}
                          className="transition hover:bg-secondary/40"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {c.pictureUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={c.pictureUrl}
                                  alt={c.displayName}
                                  className="h-8 w-8 rounded-full object-cover border border-border"
                                />
                              ) : (
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${avatarGradient(c.lineUserId)}`}
                                >
                                  {(c.displayName || "E").slice(0, 1).toUpperCase()}
                                </span>
                              )}
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-foreground">
                                  {c.displayName}
                                </div>
                                <div className="truncate font-mono text-[11px] text-muted-foreground">
                                  {c.lineUserId}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {c.activeCarLabel ? (
                              <span className="font-medium text-foreground">
                                {c.activeCarLabel}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">
                                ยังไม่เลือกรถ
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-medium text-foreground tabular-nums">
                            {c.sessionCount}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            ฿{formatThb(c.totalActualCostThb)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground tabular-nums">
                            {formatNumber(c.totalActualKwh)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-primary tabular-nums">
                            {c.avgCostPerKm !== null
                              ? `${formatNumber(c.avgCostPerKm)} ฿`
                              : "-"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomerId(c.lineUserId)}
                              className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              ดูประวัติ
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Car Catalog */}
        {activeTab === "cars" && data && (
          <CarCatalogManager cars={data.cars} onRefresh={fetchOverview} />
        )}

        {/* Tab 3: Recent Sessions & LINE Logs */}
        {activeTab === "sessions" && data && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Recent Charging Sessions */}
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <header className="border-b border-border/70 px-4 py-3">
                <h3 className="text-sm font-semibold text-foreground">
                  รายการชาร์จล่าสุด ({data.recentSessions.length})
                </h3>
              </header>
              <div className="divide-y divide-border/70 max-h-[540px] overflow-y-auto">
                {data.recentSessions.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    ยังไม่มีรายการชาร์จ
                  </p>
                ) : (
                  data.recentSessions.map((s) => (
                    <div key={s.id} className="px-4 py-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground truncate">
                          {s.userDisplayName || s.lineUserId} · {s.carBrand}{" "}
                          {s.carModel}
                        </span>
                        {s.status === "completed" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.2 text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            ครบแล้ว
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.2 text-[10px] font-semibold text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
                            <Clock className="h-3 w-3" />
                            รอยอดจริง
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          {s.startPercent}%→{s.targetPercent}%
                        </span>
                        <span>~฿{formatThb(s.estimatedCostThb)}</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          จริง:{" "}
                          {s.actualCostThb !== null
                            ? `฿${formatThb(s.actualCostThb)} (${formatNumber(s.actualKwh)} kWh)`
                            : "-"}
                        </span>
                        <span>ไมล์ {formatInteger(s.odometerKm)}</span>
                        {s.costPerKm !== null && (
                          <span className="font-semibold text-primary">
                            {formatNumber(s.costPerKm)} ฿/กม.
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* LINE Message Logs */}
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <header className="border-b border-border/70 px-4 py-3">
                <h3 className="text-sm font-semibold text-foreground">
                  LINE Messaging Logs ({data.lineLogs.length})
                </h3>
              </header>
              <div className="divide-y divide-border/70 max-h-[540px] overflow-y-auto">
                {data.lineLogs.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    ยังไม่มี log ข้อความ LINE
                  </p>
                ) : (
                  data.lineLogs.map((log) => (
                    <div key={log.id} className="px-4 py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {log.direction === "outbound" ? "↗ ส่งถึง" : "↙ รับจาก"}{" "}
                          {log.userDisplayName || log.lineUserId}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.2 font-mono text-[10px] font-medium ${
                            log.status === "sent"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                              : log.status === "simulated"
                                ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300"
                                : log.status === "received"
                                  ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300"
                                  : "border-red-200 bg-red-50 text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300"
                          }`}
                        >
                          {log.mode} · {log.status}
                        </span>
                      </div>
                      <p className="text-muted-foreground">
                        {log.payloadSummary}
                      </p>
                      {log.errorMessage && (
                        <p className="font-mono text-[11px] text-red-600 dark:text-red-400">
                          {log.errorMessage}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Customer Detail Drawer */}
      <CustomerDrawer
        lineUserId={selectedCustomerId}
        onClose={() => setSelectedCustomerId(null)}
      />
    </div>
  );
}
