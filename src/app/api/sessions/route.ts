import { NextResponse } from "next/server";
import {
  createChargingSession,
  getUserVehicleById,
  getVehicleStats,
  listChargingSessions,
} from "@/lib/db";
import { calculateChargeEstimate } from "@/lib/ev-calc";
import { sendActualCostFollowUpMessage } from "@/lib/line";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lineUserId = searchParams.get("lineUserId")?.trim() || undefined;
    const userVehicleId = searchParams.get("vehicleId")?.trim() || undefined;

    if (!lineUserId) {
      return NextResponse.json(
        { error: "ต้องระบุ lineUserId" },
        { status: 400 }
      );
    }

    const sessions = await listChargingSessions({
      lineUserId,
      userVehicleId,
      limit: 100,
    });
    const stats = await getVehicleStats(lineUserId, userVehicleId);

    return NextResponse.json({ sessions, stats });
  } catch (err) {
    console.error("GET /api/sessions error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดประวัติการชาร์จได้" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lineUserId = String(body.lineUserId || "").trim();
    const userVehicleId = String(body.userVehicleId || "").trim();
    const startPercent = Number(body.startPercent);
    const targetPercent = Number(body.targetPercent);
    const pricePerKwh = Number(body.pricePerKwh);
    const odometerKm = Number(body.odometerKm);
    const stationName = body.stationName ? String(body.stationName) : null;
    const note = body.note ? String(body.note) : null;

    if (!lineUserId || !userVehicleId) {
      return NextResponse.json(
        { error: "กรุณาเลือกรถ EV ก่อนทำการคำนวณ" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(startPercent) ||
      !Number.isFinite(targetPercent) ||
      startPercent < 0 ||
      startPercent >= 100 ||
      targetPercent <= startPercent ||
      targetPercent > 100
    ) {
      return NextResponse.json(
        { error: "กรุณาระบุ % แบตเริ่มต้นและ % แบตเป้าหมายให้ถูกต้อง (เป้าหมายต้องมากกว่าเริ่มต้น)" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(pricePerKwh) || pricePerKwh <= 0) {
      return NextResponse.json(
        { error: "กรุณาระบุราคาค่าไฟต่อหน่วย (บาท/kWh) ให้ถูกต้อง" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(odometerKm) || odometerKm < 0) {
      return NextResponse.json(
        { error: "กรุณาระบุเลขไมล์ปัจจุบันให้ถูกต้อง" },
        { status: 400 }
      );
    }

    const vehicle = await getUserVehicleById(userVehicleId);
    if (!vehicle || vehicle.lineUserId !== lineUserId) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลรถของผู้ใช้นี้" },
        { status: 404 }
      );
    }

    const estimate = calculateChargeEstimate({
      batteryKwh: vehicle.effectiveBatteryKwh,
      startPercent,
      targetPercent,
      pricePerKwh,
    });

    const session = await createChargingSession({
      lineUserId,
      userVehicleId: vehicle.id,
      carModelId: vehicle.carModelId,
      batteryKwhSnapshot: vehicle.effectiveBatteryKwh,
      startPercent,
      targetPercent,
      pricePerKwh,
      odometerKm,
      estimatedKwh: estimate.estimatedKwh,
      estimatedCostThb: estimate.estimatedCostThb,
      stationName,
      note,
    });

    // Push follow-up LINE message asking for actual cost paid
    const lineNotification = await sendActualCostFollowUpMessage(session);

    const sessions = await listChargingSessions({
      lineUserId,
      userVehicleId: vehicle.id,
      limit: 100,
    });
    const stats = await getVehicleStats(lineUserId, vehicle.id);

    return NextResponse.json(
      {
        session: sessions.find((s) => s.id === session.id) || session,
        lineNotification,
        sessions,
        stats,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/sessions error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกการคำนวณค่าชาร์จได้" },
      { status: 500 }
    );
  }
}
