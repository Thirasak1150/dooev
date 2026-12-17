"use client";

import { useMemo, useState } from "react";
import {
  BatteryCharging,
  Car,
  Check,
  Gauge,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { CarModel, UserVehicle } from "@/lib/types";

interface CarSelectorProps {
  carModels: CarModel[];
  userVehicles: UserVehicle[];
  activeVehicle: UserVehicle | null;
  isOnboarding?: boolean;
  onAddVehicle: (payload: {
    carModelId: string;
    nickname?: string;
    licensePlate?: string;
  }) => Promise<void>;
  onSwitchVehicle: (vehicleId: string) => Promise<void>;
}

export function CarSelector({
  carModels,
  userVehicles,
  activeVehicle,
  isOnboarding = false,
  onAddVehicle,
  onSwitchVehicle,
}: CarSelectorProps) {
  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string>("ALL");
  const [pickedCar, setPickedCar] = useState<CarModel | null>(null);
  const [nickname, setNickname] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [saving, setSaving] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const brands = useMemo(() => {
    const set = new Set(carModels.map((c) => c.brand));
    return ["ALL", ...Array.from(set).sort()];
  }, [carModels]);

  const filteredCars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return carModels.filter((car) => {
      if (selectedBrand !== "ALL" && car.brand !== selectedBrand) return false;
      if (!q) return true;
      return (
        car.brand.toLowerCase().includes(q) ||
        car.model.toLowerCase().includes(q) ||
        String(car.batteryKwh).includes(q)
      );
    });
  }, [carModels, selectedBrand, search]);

  async function handleConfirmAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!pickedCar) return;
    setSaving(true);
    try {
      await onAddVehicle({
        carModelId: pickedCar.id,
        nickname: nickname.trim() || undefined,
        licensePlate: licensePlate.trim() || undefined,
      });
      setPickedCar(null);
      setNickname("");
      setLicensePlate("");
    } finally {
      setSaving(false);
    }
  }

  async function handleSwitch(vehicleId: string) {
    setSwitchingId(vehicleId);
    try {
      await onSwitchVehicle(vehicleId);
    } finally {
      setSwitchingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {isOnboarding && (
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-5 text-white shadow-lg shadow-emerald-600/20">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            เริ่มต้นใช้งานง่ายๆ ใน 1 ขั้นตอน
          </div>
          <h1 className="mt-3 text-xl font-bold leading-snug">
            เลือกรุ่นรถ EV ของคุณก่อนเลย
          </h1>
          <p className="mt-1 text-sm text-emerald-50/90">
            ระบบจะดึงขนาดแบตเตอรี่ (kWh) อัตโนมัติ เพื่อคำนวณค่าชาร์จล่วงหน้าและเก็บประวัติเลขไมล์ให้รถของคุณ
          </p>
        </div>
      )}

      {/* Existing user vehicles */}
      {userVehicles.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Car className="h-4 w-4 text-emerald-600" />
              รถในบัญชีของคุณ ({userVehicles.length})
            </h2>
            <span className="text-xs text-slate-500">แตะเพื่อสลับคัน</span>
          </div>

          <div className="space-y-2.5">
            {userVehicles.map((v) => {
              const isActive = activeVehicle?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={switchingId === v.id}
                  onClick={() => handleSwitch(v.id)}
                  className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                    isActive
                      ? "border-emerald-500 bg-emerald-50/70 shadow-sm ring-1 ring-emerald-500/30"
                      : "border-slate-200 bg-white hover:border-emerald-300"
                  }`}
                >
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={v.imageUrl || "/cars/ev-suv-emerald.svg"}
                      alt={`${v.brand} ${v.model}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        {v.brand}
                      </span>
                      {v.licensePlate && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {v.licensePlate}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-sm font-bold text-slate-900">
                      {v.nickname ? `${v.nickname} · ` : ""}
                      {v.model}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                      <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />
                      แบตเตอรี่ {v.effectiveBatteryKwh} kWh
                    </p>
                  </div>
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      isActive
                        ? "bg-emerald-600 text-white"
                        : "border border-slate-300 text-transparent"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Catalog to add new vehicle */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Plus className="h-4 w-4 text-emerald-600" />
            {userVehicles.length > 0 ? "เพิ่มรถ EV คันใหม่" : "เลือกรุ่นรถ EV"}
          </h2>
          <span className="text-xs text-slate-500">
            {filteredCars.length} รุ่น
          </span>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหายี่ห้อ หรือ รุ่นรถ เช่น BYD, Atto 3, Model Y..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        {/* Brand Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {brands.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(brand)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                selectedBrand === brand
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
              }`}
            >
              {brand === "ALL" ? "ทุกยี่ห้อ" : brand}
            </button>
          ))}
        </div>

        {/* Car Model Grid */}
        {filteredCars.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              ไม่พบรุ่นรถที่ค้นหา
            </p>
            <p className="mt-1 text-xs text-slate-400">
              แอดมินสามารถเพิ่มรุ่นรถใหม่ได้จากหน้าหลังบ้าน (/admin)
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredCars.map((car) => (
              <button
                key={car.id}
                type="button"
                onClick={() => setPickedCar(car)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xs transition-all hover:border-emerald-500 hover:shadow-md active:scale-[0.99]"
              >
                <div className="relative h-28 w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={car.imageUrl || "/cars/ev-suv-emerald.svg"}
                    alt={`${car.brand} ${car.model}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-2 top-2 rounded-full bg-slate-900/80 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur">
                    {car.batteryKwh} kWh
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    {car.brand}
                  </span>
                  <h3 className="mt-0.5 line-clamp-2 text-xs font-bold text-slate-900 leading-snug">
                    {car.model}
                  </h3>
                  {car.rangeKm && (
                    <div className="mt-auto pt-2 flex items-center gap-1 text-[11px] text-slate-500">
                      <Gauge className="h-3 w-3 text-slate-400" />
                      วิ่งได้ ~{car.rangeKm} กม.
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Confirmation Sheet Modal */}
      {pickedCar && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-3 sm:items-center backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  {pickedCar.brand}
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {pickedCar.model}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickedCar(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 border border-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pickedCar.imageUrl || "/cars/ev-suv-emerald.svg"}
                alt={pickedCar.model}
                className="h-16 w-24 rounded-xl object-cover bg-white"
              />
              <div>
                <p className="text-xs text-slate-500">ความจุแบตเตอรี่</p>
                <p className="text-lg font-extrabold text-emerald-700">
                  {pickedCar.batteryKwh} kWh
                </p>
                {pickedCar.rangeKm && (
                  <p className="text-xs text-slate-500">
                    ระยะทางมาตรฐาน ~{pickedCar.rangeKm} กม.
                  </p>
                )}
              </div>
            </div>

            <form onSubmit={handleConfirmAdd} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่อเล่นรถ (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="เช่น น้องขาว, คันหลัก"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ทะเบียนรถ (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="เช่น กข 1234 กทม."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-2 w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? "กำลังบันทึก..." : "ยืนยันเลือกรถคันนี้"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
