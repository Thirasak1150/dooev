import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createCarModel, listCarModels } from "@/lib/db";
import { saveCarImageFile } from "@/lib/uploads";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get("all") === "1";
    const isAdmin = includeAll ? await isAdminAuthenticated() : false;
    const cars = await listCarModels(includeAll && isAdmin);
    return NextResponse.json({ cars });
  } catch (err) {
    console.error("GET /api/cars error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดรายการรุ่นรถได้" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = request.headers.get("content-type") || "";
    let brand = "";
    let model = "";
    let batteryKwh = 0;
    let rangeKm: number | null = null;
    let imageUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      brand = String(formData.get("brand") || "").trim();
      model = String(formData.get("model") || "").trim();
      batteryKwh = Number(formData.get("batteryKwh") || 0);
      const rangeRaw = formData.get("rangeKm");
      rangeKm = rangeRaw && String(rangeRaw).trim() ? Number(rangeRaw) : null;
      const imageUrlRaw = formData.get("imageUrl");
      if (imageUrlRaw && String(imageUrlRaw).trim()) {
        imageUrl = String(imageUrlRaw).trim();
      }
      const imageFile = formData.get("image");
      if (imageFile instanceof File && imageFile.size > 0) {
        imageUrl = await saveCarImageFile(imageFile);
      }
    } else {
      const body = await request.json();
      brand = String(body.brand || "").trim();
      model = String(body.model || "").trim();
      batteryKwh = Number(body.batteryKwh || 0);
      rangeKm = body.rangeKm ? Number(body.rangeKm) : null;
      imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
    }

    if (!brand || !model || !Number.isFinite(batteryKwh) || batteryKwh <= 0) {
      return NextResponse.json(
        { error: "กรุณากรอกยี่ห้อ รุ่นรถ และขนาดแบตเตอรี่ (kWh) ให้ถูกต้อง" },
        { status: 400 }
      );
    }

    const car = await createCarModel({
      brand,
      model,
      batteryKwh,
      rangeKm,
      imageUrl: imageUrl || "/cars/ev-suv-emerald.svg",
    });

    return NextResponse.json({ car }, { status: 201 });
  } catch (err) {
    console.error("POST /api/cars error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "ไม่สามารถเพิ่มรุ่นรถ EV ได้",
      },
      { status: 400 }
    );
  }
}
