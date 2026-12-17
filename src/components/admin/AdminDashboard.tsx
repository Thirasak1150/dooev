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
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-xl border border-slate-200">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-lg">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              EV Charge Admin
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              เข้าสู่ระบบหลังบ้านเพื่อจัดการรุ่นรถ EV และดูข้อมูลลูกค้า
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                รหัสผ่านแอดมิน
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน (ค่าเริ่มต้น: admin1234)"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            {loginError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loggingIn ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบหลังบ้าน"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              กลับไปหน้า LINE LIFF ผู้ใช้งาน
            </Link>
          </div>
        </div>
      </div>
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
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                EV Charge Admin Panel
              </h1>
              <p className="text-xs text-slate-500">
                ระบบจัดการข้อมูลลูกค้า & คลังรุ่นรถ EV (LINE LIFF)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOverview}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              รีเฟรช
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              เปิดหน้า LIFF
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              ออก
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* LINE Connection Status Bar */}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-slate-700">
                สถานะการเชื่อมต่อ LINE:
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                  data.lineConfig.hasLiffId
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                LIFF ID: {data.lineConfig.hasLiffId ? "เชื่อมต่อแล้ว" : "โหมด Demo"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                  data.lineConfig.hasChannelToken
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                LINE Push API:{" "}
                {data.lineConfig.hasChannelToken ? "พร้อมส่งจริง" : "จำลองข้อความ"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                  data.lineConfig.hasChannelSecret
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                Webhook Signature:{" "}
                {data.lineConfig.hasChannelSecret ? "เปิดใช้งาน" : "โหมดทดสอบ"}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Webhook: /api/line/webhook
            </span>
          </div>
        )}

        {/* KPI Cards */}
        {data && (
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Users className="h-4 w-4 text-emerald-600" />
                ลูกค้าทั้งหมด
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatInteger(data.overview.totalUsers)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Car className="h-4 w-4 text-sky-600" />
                รุ่นรถ EV ที่เปิดใช้
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatInteger(data.overview.totalActiveCars)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Zap className="h-4 w-4 text-amber-500" />
                รอบชาร์จทั้งหมด
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatInteger(data.overview.totalSessions)}
              </p>
              <p className="text-[11px] text-slate-400">
                ครบ {data.overview.completedSessions} · รอยอดจริง{" "}
                {data.overview.pendingSessions}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Coins className="h-4 w-4 text-emerald-600" />
                ยอดจ่ายจริงสะสม
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">
                ฿{formatThb(data.overview.totalActualCostThb)}
              </p>
              <p className="text-[11px] text-slate-400">
                {formatNumber(data.overview.totalActualKwh)} kWh
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs col-span-2 lg:col-span-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Gauge className="h-4 w-4 text-sky-600" />
                เฉลี่ยค่าไฟทั้งระบบ
              </div>
              <p className="mt-2 text-2xl font-extrabold text-sky-700">
                {data.overview.avgCostPerKm !== null
                  ? `${formatNumber(data.overview.avgCostPerKm)} ฿/กม.`
                  : "-"}
              </p>
              <p className="text-[11px] text-slate-400">
                ระยะทางรวม {formatInteger(data.overview.totalDistanceKm)} กม.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("customers")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeTab === "customers"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Users className="h-4 w-4" />
            ข้อมูลลูกค้า ({data?.customers.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("cars")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeTab === "cars"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Car className="h-4 w-4" />
            จัดการรุ่นรถ EV & อัปโหลดรูป ({data?.cars.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sessions")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeTab === "sessions"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            ประวัติการชาร์จ & LINE Logs
          </button>
        </div>

        {/* Tab 1: Customers */}
        {activeTab === "customers" && data && (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="ค้นหาชื่อลูกค้า, LINE ID, หรือรุ่นรถ..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">ลูกค้า (LINE)</th>
                      <th className="px-4 py-3">รถ EV ที่ใช้งาน</th>
                      <th className="px-4 py-3 text-right">รอบชาร์จ</th>
                      <th className="px-4 py-3 text-right">ยอดจ่ายจริง</th>
                      <th className="px-4 py-3 text-right">ไฟรวม (kWh)</th>
                      <th className="px-4 py-3 text-right">เฉลี่ย ฿/กม.</th>
                      <th className="px-4 py-3 text-center">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-sm text-slate-400"
                        >
                          ยังไม่มีข้อมูลลูกค้าในระบบ — ลองเปิดหน้า LIFF แล้วเลือกรถและบันทึกการชาร์จดูได้เลย!
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((c) => (
                        <tr key={c.lineUserId} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">
                              {c.displayName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              {c.lineUserId}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {c.activeCarLabel ? (
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                {c.activeCarLabel}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">
                                ยังไม่เลือกรถ
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-700">
                            {c.sessionCount}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-emerald-700">
                            ฿{formatThb(c.totalActualCostThb)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {formatNumber(c.totalActualKwh)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-sky-700">
                            {c.avgCostPerKm !== null
                              ? `${formatNumber(c.avgCostPerKm)} ฿`
                              : "-"}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomerId(c.lineUserId)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-emerald-600 hover:text-white transition"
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
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Charging Sessions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                รายการชาร์จล่าสุด ({data.recentSessions.length})
              </h3>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {data.recentSessions.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    ยังไม่มีรายการชาร์จ
                  </p>
                ) : (
                  data.recentSessions.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {s.userDisplayName || s.lineUserId} · {s.carBrand}{" "}
                          {s.carModel}
                        </span>
                        {s.status === "completed" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            ครบแล้ว
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Clock className="h-3 w-3" />
                            รอยอดจริง
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-slate-600">
                        <span>
                          แบต {s.startPercent}%→{s.targetPercent}%
                        </span>
                        <span>ประมาณ ฿{formatThb(s.estimatedCostThb)}</span>
                        <span className="font-bold text-emerald-700">
                          จ่ายจริง:{" "}
                          {s.actualCostThb !== null
                            ? `฿${formatThb(s.actualCostThb)} (${formatNumber(s.actualKwh)} kWh)`
                            : "รอระบุ"}
                        </span>
                        <span>ไมล์ {formatInteger(s.odometerKm)} กม.</span>
                        {s.costPerKm !== null && (
                          <span className="font-bold text-sky-700">
                            {formatNumber(s.costPerKm)} ฿/กม.
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* LINE Message Logs */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                ประวัติข้อความ LINE แจ้งเตือนถามยอดจ่ายจริง ({data.lineLogs.length})
              </h3>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {data.lineLogs.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    ยังไม่มี log ข้อความ LINE
                  </p>
                ) : (
                  data.lineLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">
                          {log.direction === "outbound" ? "↗ ส่งถึง" : "↙ รับจาก"}{" "}
                          {log.userDisplayName || log.lineUserId}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            log.status === "sent"
                              ? "bg-emerald-100 text-emerald-800"
                              : log.status === "simulated"
                                ? "bg-amber-100 text-amber-800"
                                : log.status === "received"
                                  ? "bg-sky-100 text-sky-800"
                                  : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {log.mode} · {log.status}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{log.payloadSummary}</p>
                      {log.errorMessage && (
                        <p className="mt-1 text-rose-600">{log.errorMessage}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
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
