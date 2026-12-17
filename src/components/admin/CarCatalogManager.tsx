"use client";

import { useRef, useState } from "react";
import {
  BatteryCharging,
  Edit3,
  ImagePlus,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { CarModel } from "@/lib/types";

interface CarCatalogManagerProps {
  cars: CarModel[];
  onRefresh: () => Promise<void>;
}

export function CarCatalogManager({ cars, onRefresh }: CarCatalogManagerProps) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<CarModel | null>(null);

  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [batteryKwh, setBatteryKwh] = useState("");
  const [rangeKm, setRangeKm] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = cars.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.brand.toLowerCase().includes(q) ||
      c.model.toLowerCase().includes(q) ||
      String(c.batteryKwh).includes(q)
    );
  });

  function openCreateModal() {
    setEditingCar(null);
    setBrand("");
    setModel("");
    setBatteryKwh("");
    setRangeKm("");
    setIsActive(true);
    setImageFile(null);
    setPreviewUrl(null);
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(car: CarModel) {
    setEditingCar(car);
    setBrand(car.brand);
    setModel(car.model);
    setBatteryKwh(String(car.batteryKwh));
    setRangeKm(car.rangeKm ? String(car.rangeKm) : "");
    setIsActive(car.isActive);
    setImageFile(null);
    setPreviewUrl(car.imageUrl);
    setError(null);
    setModalOpen(true);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB");
      return;
    }
    setError(null);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (
      !brand.trim() ||
      !model.trim() ||
      !batteryKwh ||
      Number(batteryKwh) <= 0
    ) {
      setError("กรุณากรอกยี่ห้อ รุ่นรถ และขนาดแบตเตอรี่ (kWh) ให้ครบถ้วน");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("brand", brand.trim());
      formData.append("model", model.trim());
      formData.append("batteryKwh", batteryKwh);
      formData.append("rangeKm", rangeKm.trim());
      formData.append("isActive", String(isActive));
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const url = editingCar
        ? `/api/cars/${encodeURIComponent(editingCar.id)}`
        : "/api/cars";
      const method = editingCar ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "บันทึกข้อมูลรถไม่สำเร็จ");
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(car: CarModel) {
    const ok = window.confirm(
      `ต้องการลบ "${car.brand} ${car.model}" ใช่หรือไม่?\n(หากมีลูกค้าใช้งานอยู่ ระบบจะซ่อนไว้แทนเพื่อเก็บประวัติลูกค้า)`
    );
    if (!ok) return;

    const res = await fetch(`/api/cars/${encodeURIComponent(car.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await onRefresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหายี่ห้อ รุ่นรถ หรือขนาดแบต..."
            className="h-9 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          เพิ่มรุ่นรถ EV + อัปโหลดรูป
        </button>
      </div>

      {/* Car Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((car) => (
          <div
            key={car.id}
            className={`flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition ${
              car.isActive ? "" : "opacity-55"
            }`}
          >
            <div className="relative h-36 w-full border-b border-border/60 bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={car.imageUrl || "/cars/ev-suv-emerald.svg"}
                alt={`${car.brand} ${car.model}`}
                className="h-full w-full object-cover"
              />
              <span className="absolute right-2.5 top-2.5 rounded-full border border-white/20 bg-slate-950/75 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur">
                {car.batteryKwh} kWh
              </span>
              {!car.isActive && (
                <span className="absolute left-2.5 top-2.5 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  ซ่อนอยู่
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col p-4">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                {car.brand}
              </span>
              <h3 className="mt-0.5 text-sm font-semibold text-foreground">
                {car.model}
              </h3>
              <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-500" />
                  {car.batteryKwh} kWh
                </span>
                {car.rangeKm && <span>~{car.rangeKm} km</span>}
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-border/70 pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(car)}
                  className="flex-1 inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground transition hover:border-input"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  แก้ไข / รูปภาพ
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(car)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  title="ลบ/ซ่อนรุ่นรถ"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl max-h-[92vh] overflow-y-auto">
            <header className="flex items-center justify-between border-b border-border/70 px-5 py-4">
              <h3 className="text-base font-semibold text-foreground">
                {editingCar ? "แก้ไขข้อมูลรุ่นรถ EV" : "เพิ่มรุ่นรถ EV ใหม่"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {/* Image Upload Dropzone */}
              <div>
                <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  รูปรถ EV (JPG, PNG, WEBP, SVG สูงสุด 5MB)
                </span>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative flex h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-input bg-secondary/50 transition hover:border-primary"
                >
                  {previewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Car preview"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900">
                          <Upload className="h-3.5 w-3.5" />
                          เปลี่ยนรูปภาพ
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground">
                      <ImagePlus className="h-8 w-8 group-hover:text-primary" />
                      <p className="mt-2 text-xs font-semibold text-foreground">
                        คลิกเพื่ออัปโหลดรูปรถ
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        PNG, JPG, WEBP สูงสุด 5MB
                      </p>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    ยี่ห้อ (Brand) *
                  </span>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="BYD, Tesla, Zeekr"
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    รุ่นย่อย (Model) *
                  </span>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Sealion 7 Performance"
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    ขนาดแบตเตอรี่ (kWh) *
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={batteryKwh}
                    onChange={(e) => setBatteryKwh(e.target.value)}
                    placeholder="60.48"
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    ระยะทางต่อชาร์จ (กม.)
                  </span>
                  <input
                    type="number"
                    min="50"
                    value={rangeKm}
                    onChange={(e) => setRangeKm(e.target.value)}
                    placeholder="480 (ไม่บังคับ)"
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>

              {editingCar && (
                <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                  เปิดแสดงรุ่นรถนี้ให้ลูกค้าเลือกในหน้า LIFF
                </label>
              )}

              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 rounded-full border border-border bg-card px-4 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-50"
                >
                  {saving ? "กำลังบันทึก..." : "บันทึกข้อมูลรถ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
