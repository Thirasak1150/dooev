import { NextResponse } from "next/server";
import {
  addOrSelectUserVehicle,
  getCarModelById,
  getUserById,
  getVehicleStats,
  listChargingSessions,
  listUserVehicles,
  setActiveUserVehicle,
  upsertUser,
} from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lineUserId = searchParams.get("lineUserId")?.trim();
  if (!lineUserId) {
    return NextResponse.json({ error: "ต้องระบุ lineUserId" }, { status: 400 });
  }
  const user = await getUserById(lineUserId);
  const vehicles = await listUserVehicles(lineUserId);
  return NextResponse.json({ user, vehicles });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lineUserId = String(body.lineUserId || "").trim();
    const carModelId = String(body.carModelId || "").trim();
    const nickname = body.nickname ? String(body.nickname) : null;
    const licensePlate = body.licensePlate ? String(body.licensePlate) : null;
    const customBatteryKwh =
      body.customBatteryKwh && Number(body.customBatteryKwh) > 0
        ? Number(body.customBatteryKwh)
        : null;

    if (!lineUserId || !carModelId) {
      return NextResponse.json(
        { error: "กรุณาระบุผู้ใช้และรุ่นรถ EV" },
        { status: 400 }
      );
    }

    const carModel = await getCarModelById(carModelId);
    if (!carModel) {
      return NextResponse.json({ error: "ไม่พบรุ่นรถที่เลือก" }, { status: 404 });
    }

    // Ensure user exists
    if (!(await getUserById(lineUserId))) {
      await upsertUser({
        lineUserId,
        displayName: String(body.displayName || "ผู้ใช้ EV"),
      });
    }

    const vehicle = await addOrSelectUserVehicle({
      lineUserId,
      carModelId,
      nickname,
      licensePlate,
      customBatteryKwh,
      setAsActive: true,
    });

    const vehicles = await listUserVehicles(lineUserId);
    const sessions = await listChargingSessions({
      lineUserId,
      userVehicleId: vehicle.id,
      limit: 100,
    });
    const stats = await getVehicleStats(lineUserId, vehicle.id);

    return NextResponse.json(
      { vehicle, vehicles, sessions, stats },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/users/vehicles error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกรถของผู้ใช้ได้" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const lineUserId = String(body.lineUserId || "").trim();
    const vehicleId = String(body.vehicleId || "").trim();

    if (!lineUserId || !vehicleId) {
      return NextResponse.json(
        { error: "กรุณาระบุ lineUserId และ vehicleId" },
        { status: 400 }
      );
    }

    const ok = await setActiveUserVehicle(lineUserId, vehicleId);
    if (!ok) {
      return NextResponse.json({ error: "ไม่พบรถคันนี้ในบัญชีผู้ใช้" }, { status: 404 });
    }

    const vehicles = await listUserVehicles(lineUserId);
    const activeVehicle = vehicles.find((v) => v.id === vehicleId) || null;
    const sessions = await listChargingSessions({
      lineUserId,
      userVehicleId: vehicleId,
      limit: 100,
    });
    const stats = await getVehicleStats(lineUserId, vehicleId);

    return NextResponse.json({ activeVehicle, vehicles, sessions, stats });
  } catch (err) {
    console.error("PATCH /api/users/vehicles error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถเปลี่ยนรถที่ใช้งานได้" },
      { status: 500 }
    );
  }
}
