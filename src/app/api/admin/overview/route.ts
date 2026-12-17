import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getAdminOverview,
  listAdminCustomers,
  listCarModels,
  listChargingSessions,
  listLineMessageLogs,
} from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const overview = getAdminOverview();
  const customers = listAdminCustomers();
  const cars = listCarModels(true);
  const recentSessions = listChargingSessions({ limit: 50 });
  const lineLogs = listLineMessageLogs(40);

  return NextResponse.json({
    overview,
    customers,
    cars,
    recentSessions,
    lineLogs,
    lineConfig: {
      hasLiffId: Boolean(process.env.NEXT_PUBLIC_LIFF_ID?.trim()),
      hasChannelToken: Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim()),
      hasChannelSecret: Boolean(process.env.LINE_CHANNEL_SECRET?.trim()),
    },
  });
}
