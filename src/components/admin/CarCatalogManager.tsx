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

    if (!brand.trim() || !model.trim() || !batteryKwh || Number(batteryKwh) <= 0) {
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
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหายี่ห้อ รุ่นรถ หรือขนาดแบต..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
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
            className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
              car.isActive
                ? "border-slate-200"
                : "border-slate-200 opacity-60"
            }`}
          >
            <div className="relative h-40 w-full bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={car.imageUrl || "/cars/ev-suv-emerald.svg"}
                alt={`${car.brand} ${car.model}`}
                className="h-full w-full object-cover"
              />
              <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                {car.batteryKwh} kWh
              </span>
              {!car.isActive && (
                <span className="absolute left-2.5 top-2.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  ซ่อนอยู่
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col p-4">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                {car.brand}
              </span>
              <h3 className="mt-0.5 text-sm font-bold text-slate-900">
                {car.model}
              </h3>
              <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />
                  {car.batteryKwh} kWh
                </span>
                {car.rangeKm && <span>~{car.rangeKm} กม.</span>}
              </div>

              <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEditModal(car)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  แก้ไข / รูปภาพ
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(car)}
                  className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="ลบ/ซ่อนรุ่นรถ"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCar ? "แก้ไขข้อมูลรุ่นรถ EV" : "เพิ่มรุ่นรถ EV ใหม่"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Image Upload Dropzone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  รูปรถ EV (อัปโหลด JPG, PNG, WEBP ไม่เกิน 5MB)
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative flex h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-emerald-500 hover:bg-emerald-50/30"
                >
                  {previewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Car preview"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40 opacity-0 transition group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-900">
                          <Upload className="h-3.5 w-3.5" />
                          เปลี่ยนรูปภาพ
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center text-slate-400">
                      <ImagePlus className="h-9 w-9 text-slate-400 group-hover:text-emerald-600" />
                      <p className="mt-2 text-xs font-semibold text-slate-600">
                        คลิกเพื่อเลือกรูปรถจากเครื่อง
                      </p>
                      <p className="text-[11px] text-slate-400">
                        รองรับ PNG, JPG, WEBP สูงสุด 5MB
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
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ยี่ห้อ (Brand) *
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="เช่น BYD, Tesla, Zeekr"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    รุ่นย่อย (Model) *
                  </label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="เช่น Sealion 7 Performance"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ขนาดแบตเตอรี่ (kWh) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={batteryKwh}
                    onChange={(e) => setBatteryKwh(e.target.value)}
                    placeholder="เช่น 60.48"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ระยะทางต่อชาร์จ (กม.)
                  </label>
                  <input
                    type="number"
                    min="50"
                    value={rangeKm}
                    onChange={(e) => setRangeKm(e.target.value)}
                    placeholder="เช่น 480 (ไม่บังคับ)"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {editingCar && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                  />
                  เปิดแสดงรุ่นรถนี้ให้ลูกค้าเลือกในหน้า LIFF
                </label>
              )}

              {error && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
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
