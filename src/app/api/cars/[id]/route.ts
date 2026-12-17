import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { deleteCarModel, updateCarModel } from "@/lib/db";
import { saveCarImageFile } from "@/lib/uploads";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const contentType = request.headers.get("content-type") || "";
    const updates: {
      brand?: string;
      model?: string;
      batteryKwh?: number;
      rangeKm?: number | null;
      imageUrl?: string | null;
      isActive?: boolean;
    } = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      if (formData.has("brand")) updates.brand = String(formData.get("brand"));
      if (formData.has("model")) updates.model = String(formData.get("model"));
      if (formData.has("batteryKwh")) {
        updates.batteryKwh = Number(formData.get("batteryKwh"));
      }
      if (formData.has("rangeKm")) {
        const raw = String(formData.get("rangeKm") || "").trim();
        updates.rangeKm = raw ? Number(raw) : null;
      }
      if (formData.has("isActive")) {
        updates.isActive = String(formData.get("isActive")) === "true";
      }
      const imageUrlRaw = formData.get("imageUrl");
      if (imageUrlRaw && String(imageUrlRaw).trim()) {
        updates.imageUrl = String(imageUrlRaw).trim();
      }
      const imageFile = formData.get("image");
      if (imageFile instanceof File && imageFile.size > 0) {
        updates.imageUrl = await saveCarImageFile(imageFile);
      }
    } else {
      const body = await request.json();
      if (body.brand !== undefined) updates.brand = String(body.brand);
      if (body.model !== undefined) updates.model = String(body.model);
      if (body.batteryKwh !== undefined)
        updates.batteryKwh = Number(body.batteryKwh);
      if (body.rangeKm !== undefined)
        updates.rangeKm = body.rangeKm ? Number(body.rangeKm) : null;
      if (body.imageUrl !== undefined)
        updates.imageUrl = body.imageUrl ? String(body.imageUrl) : null;
      if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    }

    const updated = await updateCarModel(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "ไม่พบรุ่นรถที่ต้องการแก้ไข" }, { status: 404 });
    }

    return NextResponse.json({ car: updated });
  } catch (err) {
    console.error("PATCH /api/cars/[id] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "แก้ไขข้อมูลรถไม่สำเร็จ" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const result = await deleteCarModel(id);
    if (!result.deleted && !result.archived) {
      return NextResponse.json({ error: "ไม่พบรุ่นรถนี้" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("DELETE /api/cars/[id] error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถลบข้อมูลรถได้" },
      { status: 500 }
    );
  }
}
