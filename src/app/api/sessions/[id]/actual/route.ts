import { NextResponse } from "next/server";
import {
  getChargingSessionById,
  getVehicleStats,
  listChargingSessions,
  recordActualCost,
} from "@/lib/db";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const actualCostThb = Number(body.actualCostThb);
    const actualKwhOverride =
      body.actualKwh !== undefined &&
      body.actualKwh !== null &&
      String(body.actualKwh).trim() !== ""
        ? Number(body.actualKwh)
        : null;
    const note = body.note !== undefined ? String(body.note) : undefined;

    if (!Number.isFinite(actualCostThb) || actualCostThb <= 0) {
      return NextResponse.json(
        { error: "กรุณาระบุราคาที่จ่ายจริงให้ถูกต้อง (มากกว่า 0 บาท)" },
        { status: 400 }
      );
    }

    const existing = await getChargingSessionById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "ไม่พบรายการชาร์จนี้" },
        { status: 404 }
      );
    }

    if (body.lineUserId && existing.lineUserId !== String(body.lineUserId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await recordActualCost({
      sessionId: id,
      actualCostThb,
      actualKwhOverride,
      note,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "ไม่สามารถบันทึกยอดจ่ายจริงได้" },
        { status: 500 }
      );
    }

    const sessions = await listChargingSessions({
      lineUserId: updated.lineUserId,
      userVehicleId: updated.userVehicleId,
      limit: 100,
    });
    const stats = await getVehicleStats(updated.lineUserId, updated.userVehicleId);

    return NextResponse.json({ session: updated, sessions, stats });
  } catch (err) {
    console.error("PATCH /api/sessions/[id]/actual error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการบันทึกยอดจ่ายจริง" },
      { status: 500 }
    );
  }
}
