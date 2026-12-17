import { NextResponse } from "next/server";
import {
  getVehicleStats,
  listChargingSessions,
  listUserVehicles,
  upsertUser,
} from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lineUserId = String(body.lineUserId || "").trim();
    const displayName = String(body.displayName || "ผู้ใช้ EV").trim();
    const pictureUrl = body.pictureUrl ? String(body.pictureUrl) : null;
    const statusMessage = body.statusMessage ? String(body.statusMessage) : null;

    if (!lineUserId) {
      return NextResponse.json(
        { error: "ต้องระบุ lineUserId" },
        { status: 400 }
      );
    }

    const user = await upsertUser({
      lineUserId,
      displayName,
      pictureUrl,
      statusMessage,
    });

    const vehicles = await listUserVehicles(lineUserId);
    const activeVehicle =
      vehicles.find((v) => v.id === user.activeVehicleId) || vehicles[0] || null;

    const sessions = activeVehicle
      ? await listChargingSessions({
          lineUserId,
          userVehicleId: activeVehicle.id,
          limit: 100,
        })
      : [];

    const stats = await getVehicleStats(lineUserId, activeVehicle?.id);

    return NextResponse.json({
      user,
      vehicles,
      activeVehicle,
      sessions,
      stats,
    });
  } catch (err) {
    console.error("POST /api/users/sync error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถซิงค์ข้อมูลผู้ใช้ได้" },
      { status: 500 }
    );
  }
}
