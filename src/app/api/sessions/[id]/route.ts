import { NextResponse } from "next/server";
import {
  deleteChargingSession,
  getChargingSessionById,
  getVehicleStats,
  listChargingSessions,
} from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getChargingSessionById(id);
  if (!session) {
    return NextResponse.json({ error: "ไม่พบรายการชาร์จ" }, { status: 404 });
  }
  return NextResponse.json({ session });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const lineUserId = searchParams.get("lineUserId")?.trim() || undefined;

    const existing = await getChargingSessionById(id);
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบรายการชาร์จ" }, { status: 404 });
    }

    const deleted = await deleteChargingSession(id, lineUserId);
    if (!deleted) {
      return NextResponse.json(
        { error: "ไม่สามารถลบรายการชาร์จนี้ได้" },
        { status: 403 }
      );
    }

    const sessions = await listChargingSessions({
      lineUserId: existing.lineUserId,
      userVehicleId: existing.userVehicleId,
      limit: 100,
    });
    const stats = await getVehicleStats(existing.lineUserId, existing.userVehicleId);

    return NextResponse.json({ deleted: true, sessions, stats });
  } catch (err) {
    console.error("DELETE /api/sessions/[id] error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการลบรายการ" },
      { status: 500 }
    );
  }
}
