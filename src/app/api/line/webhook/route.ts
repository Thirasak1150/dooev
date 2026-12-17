import { NextResponse } from "next/server";
import {
  getLatestPendingSessionForUser,
  getVehicleStats,
  logLineMessage,
  recordActualCost,
} from "@/lib/db";
import { formatNumber, formatThb } from "@/lib/ev-calc";
import {
  buildActualConfirmedFlexMessage,
  replyLineMessage,
  verifyLineSignature,
} from "@/lib/line";

export const runtime = "nodejs";

interface LineWebhookEvent {
  type: string;
  replyToken?: string;
  source?: {
    type?: string;
    userId?: string;
  };
  message?: {
    type?: string;
    text?: string;
  };
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "DooEV LINE Webhook",
  });
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-line-signature");

    if (!verifyLineSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const body = JSON.parse(rawBody || "{}") as { events?: LineWebhookEvent[] };
    const events = body.events || [];

    for (const event of events) {
      const userId = event.source?.userId;
      const replyToken = event.replyToken;
      if (!userId) continue;

      if (event.type === "follow" && replyToken) {
        const liffId = process.env.NEXT_PUBLIC_LIFF_ID?.trim();
        const appUrl = (
          process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
        ).replace(/\/$/, "");
        const openUrl = liffId ? `https://liff.line.me/${liffId}` : `${appUrl}/liff`;

        await replyLineMessage(replyToken, [
          {
            type: "text",
            text: `ยินดีต้อนรับสู่ DooEV! ⚡🚗\n\nเปิดแอปเพื่อเลือกรุ่นรถ EV คำนวณค่าชาร์จ บันทึกเลขไมล์ และดูสถิติบาท/กม. ได้เลย:\n${openUrl}`,
          },
        ]);
        continue;
      }

      if (event.type === "message" && event.message?.type === "text") {
        const text = (event.message.text || "").trim();

        await logLineMessage({
          lineUserId: userId,
          direction: "inbound",
          mode: process.env.LINE_CHANNEL_ACCESS_TOKEN ? "live" : "simulated",
          messageType: "user_reply",
          payloadSummary: text,
          rawPayload: event,
          status: "received",
        });

        // Parse numeric actual cost reply, e.g. "285", "285.50", "285 บาท", "จ่ายจริง 320"
        const numericMatch = text.match(/(\d+(?:\.\d{1,2})?)/);
        const pendingSession = await getLatestPendingSessionForUser(userId);

        if (numericMatch && pendingSession) {
          const actualCostThb = Number(numericMatch[1]);
          if (Number.isFinite(actualCostThb) && actualCostThb > 0) {
            const updated = await recordActualCost({
              sessionId: pendingSession.id,
              actualCostThb,
            });

            if (updated) {
              const flexReply = buildActualConfirmedFlexMessage(updated);
              if (replyToken) {
                await replyLineMessage(replyToken, [flexReply]);
              }
              await logLineMessage({
                lineUserId: userId,
                sessionId: updated.id,
                direction: "outbound",
                mode: process.env.LINE_CHANNEL_ACCESS_TOKEN
                  ? "live"
                  : "simulated",
                messageType: "actual_confirmed_reply",
                payloadSummary: `ยืนยันยอดจ่ายจริง ${formatThb(updated.actualCostThb)} ฿ (${formatNumber(updated.actualKwh)} kWh)`,
                rawPayload: flexReply,
                status: process.env.LINE_CHANNEL_ACCESS_TOKEN
                  ? "sent"
                  : "simulated",
              });
            }
            continue;
          }
        }

        // Handle summary query
        if (
          text.includes("ประวัติ") ||
          text.includes("สรุป") ||
          text.toLowerCase().includes("stat")
        ) {
          const stats = await getVehicleStats(userId);
          if (replyToken) {
            await replyLineMessage(replyToken, [
              {
                type: "text",
                text: `📊 สรุปการชาร์จ DooEV ของคุณ\n• จำนวนครั้งที่บันทึกครบ: ${stats.completedSessions} ครั้ง\n• ยอดจ่ายจริงสะสม: ${formatThb(stats.totalActualCostThb)} บาท\n• พลังงานรวม: ${formatNumber(stats.totalActualKwh)} kWh\n• เฉลี่ยค่าไฟ: ${stats.avgCostPerKm !== null ? `${formatNumber(stats.avgCostPerKm)} บาท/กม.` : "ยังไม่มีข้อมูลระยะทาง"}`,
              },
            ]);
          }
        }
      }
    }

    return NextResponse.json({ ok: true, processed: events.length });
  } catch (err) {
    console.error("POST /api/line/webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing error" },
      { status: 500 }
    );
  }
}
