import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getUserById,
  getVehicleStats,
  listChargingSessions,
  listUserVehicles,
} from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ lineUserId: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { lineUserId } = await context.params;
  const user = await getUserById(lineUserId);
  if (!user) {
    return NextResponse.json({ error: "ไม่พบข้อมูลลูกค้า" }, { status: 404 });
  }

  const [vehicles, sessions, stats] = await Promise.all([
    listUserVehicles(lineUserId),
    listChargingSessions({ lineUserId, limit: 200 }),
    getVehicleStats(lineUserId),
  ]);

  return NextResponse.json({ user, vehicles, sessions, stats });
}
