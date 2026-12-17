"use client";

import { useMemo, useState } from "react";
import {
  BatteryCharging,
  Car,
  Check,
  Gauge,
  Plus,
  Search,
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
        <section className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dooev-mascot.png"
            alt="DooEV Mascot"
            className="h-22 w-22 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              ยินดีต้อนรับสู่ DooEV
            </span>
            <h1 className="mt-1.5 text-base font-semibold tracking-tight text-foreground">
              เลือกรุ่นรถ EV ของคุณก่อนเลย
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              ดึงขนาดแบต (kWh) อัตโนมัติ พร้อมคำนวณค่าชาร์จและเก็บสถิติบาท/กม.
            </p>
          </div>
        </section>
      )}

      {/* Existing user vehicles */}
      {userVehicles.length > 0 && (
        <section className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <header className="flex items-center justify-between border-b border-border/70 px-4 py-2.5">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Car className="h-3.5 w-3.5" />
              รถในบัญชีของคุณ ({userVehicles.length})
            </h2>
            <span className="text-[11px] text-muted-foreground">
              แตะเพื่อสลับคัน
            </span>
          </header>

          <div className="divide-y divide-border/70">
            {userVehicles.map((v) => {
              const isActive = activeVehicle?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={switchingId === v.id}
                  onClick={() => handleSwitch(v.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                    isActive
                      ? "bg-emerald-50/50 dark:bg-emerald-400/5"
                      : "hover:bg-secondary/60"
                  }`}
                >
                  <div className="h-12 w-18 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={v.imageUrl || "/cars/ev-suv-emerald.svg"}
                      alt={`${v.brand} ${v.model}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                        {v.brand}
                      </span>
                      {v.licensePlate && (
                        <span className="rounded border border-border bg-secondary px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
                          {v.licensePlate}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-sm font-semibold text-foreground">
                      {v.nickname ? `${v.nickname} · ` : ""}
                      {v.model}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                      <BatteryCharging className="h-3 w-3 text-emerald-500" />
                      {v.effectiveBatteryKwh} kWh
                    </p>
                  </div>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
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
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Plus className="h-3.5 w-3.5" />
            {userVehicles.length > 0 ? "เพิ่มรถ EV คันใหม่" : "คลังรุ่นรถ EV"}
          </h2>
          <span className="font-mono text-[11px] text-muted-foreground">
            {filteredCars.length} รุ่น
          </span>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหายี่ห้อ รุ่น หรือขนาดแบต เช่น BYD, Tesla, 60..."
            className="h-9 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Brand Filter Pills — OCPP-Plankton PresetPills style */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {brands.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(brand)}
              className={`h-7 shrink-0 rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                selectedBrand === brand
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
                  : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
              }`}
            >
              {brand === "ALL" ? "ทุกยี่ห้อ" : brand}
            </button>
          ))}
        </div>

        {/* Car Model Grid */}
        {filteredCars.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-input bg-card p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              ไม่พบรุ่นรถที่ค้นหา
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              แอดมินสามารถเพิ่มรุ่นรถใหม่ได้จากหน้า /admin
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredCars.map((car) => (
              <button
                key={car.id}
                type="button"
                onClick={() => setPickedCar(car)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-xs transition hover:border-primary/60 hover:shadow-sm active:scale-[0.99]"
              >
                <div className="relative h-26 w-full overflow-hidden border-b border-border/60 bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={car.imageUrl || "/cars/ev-suv-emerald.svg"}
                    alt={`${car.brand} ${car.model}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-2 top-2 rounded-full border border-white/20 bg-slate-950/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur">
                    {car.batteryKwh} kWh
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                    {car.brand}
                  </span>
                  <h3 className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug text-foreground">
                    {car.model}
                  </h3>
                  {car.rangeKm && (
                    <div className="mt-auto pt-2 flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                      <Gauge className="h-3 w-3" />
                      ~{car.rangeKm} km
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <header className="flex items-center justify-between border-b border-border/70 px-5 py-3.5">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                  {pickedCar.brand}
                </span>
                <h3 className="text-base font-semibold text-foreground">
                  {pickedCar.model}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickedCar(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="p-5">
              <div className="flex items-center gap-3.5 rounded-xl border border-border bg-secondary/60 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pickedCar.imageUrl || "/cars/ev-suv-emerald.svg"}
                  alt={pickedCar.model}
                  className="h-16 w-24 rounded-lg border border-border bg-card object-cover"
                />
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    ความจุแบตเตอรี่
                  </p>
                  <p className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {pickedCar.batteryKwh} kWh
                  </p>
                  {pickedCar.rangeKm && (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      ระยะทางมาตรฐาน ~{pickedCar.rangeKm} กม.
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleConfirmAdd} className="mt-4 space-y-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    ชื่อเล่นรถ (ไม่บังคับ)
                  </span>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="เช่น น้องขาว, คันหลัก"
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    ทะเบียนรถ (ไม่บังคับ)
                  </span>
                  <input
                    type="text"
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    placeholder="เช่น กข 1234 กทม."
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-2 h-10 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-95 disabled:opacity-50"
                >
                  {saving ? "กำลังบันทึก..." : "ยืนยันเลือกรถคันนี้"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
