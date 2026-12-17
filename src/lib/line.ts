import crypto from "node:crypto";
import { logLineMessage, markSessionLinePrompt } from "./db";
import { formatInteger, formatNumber, formatThb } from "./ev-calc";
import type { ChargingSession } from "./types";

function getLiffActionUrl(sessionId?: string): string {
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID?.trim();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  const query = sessionId ? `?action=actual&sessionId=${encodeURIComponent(sessionId)}` : "";

  if (liffId) {
    return `https://liff.line.me/${liffId}${query}`;
  }
  return `${appUrl}/liff${query}`;
}

export function verifyLineSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.LINE_CHANNEL_SECRET?.trim();
  if (!secret) {
    // Allow local webhook testing when secret is not configured
    return true;
  }
  if (!signature) return false;
  const hash = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("base64");
  const a = Buffer.from(hash);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildAskActualCostFlexMessage(session: ChargingSession) {
  const actionUrl = getLiffActionUrl(session.id);
  const carTitle = `${session.carBrand || "EV"} ${session.carModel || ""}`.trim();

  return {
    type: "flex",
    altText: `ประมาณการค่าชาร์จ ${formatThb(session.estimatedCostThb)} บาท — ชาร์จเสร็จแล้วราคาที่จ่ายจริงคือกี่บาท?`,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#059669",
        paddingAll: "16px",
        contents: [
          {
            type: "text",
            text: "⚡ DooEV บันทึกแผนการชาร์จแล้ว",
            color: "#ffffff",
            weight: "bold",
            size: "md",
          },
          {
            type: "text",
            text: carTitle,
            color: "#d1fae5",
            size: "xs",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        paddingAll: "16px",
        contents: [
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "text",
                text: "แบตเตอรี่",
                size: "sm",
                color: "#64748b",
                flex: 4,
              },
              {
                type: "text",
                text: `${session.startPercent}% → ${session.targetPercent}%`,
                size: "sm",
                weight: "bold",
                color: "#0f172a",
                align: "end",
                flex: 6,
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "text",
                text: "ประมาณการไฟ / ราคา",
                size: "sm",
                color: "#64748b",
                flex: 5,
              },
              {
                type: "text",
                text: `${formatNumber(session.estimatedKwh)} kWh (~${formatThb(session.estimatedCostThb)} ฿)`,
                size: "sm",
                weight: "bold",
                color: "#059669",
                align: "end",
                flex: 5,
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "text",
                text: "เลขไมล์ปัจจุบัน",
                size: "sm",
                color: "#64748b",
                flex: 4,
              },
              {
                type: "text",
                text: `${formatInteger(session.odometerKm)} กม.`,
                size: "sm",
                weight: "bold",
                color: "#0f172a",
                align: "end",
                flex: 6,
              },
            ],
          },
          {
            type: "separator",
            margin: "md",
          },
          {
            type: "box",
            layout: "vertical",
            backgroundColor: "#f0fdf4",
            cornerRadius: "10px",
            paddingAll: "12px",
            margin: "md",
            contents: [
              {
                type: "text",
                text: "ชาร์จเสร็จแล้ว ราคาที่จ่ายจริงคือกี่บาท?",
                weight: "bold",
                size: "sm",
                color: "#065f46",
                wrap: true,
              },
              {
                type: "text",
                text: "กดปุ่มด้านล่าง หรือพิมพ์ตัวเลขยอดเงิน (เช่น 285) ตอบกลับในแชทนี้ได้เลย ระบบจะคำนวณหน่วยไฟจริง (kWh) และบาท/กม. ให้อัตโนมัติ",
                size: "xs",
                color: "#047857",
                wrap: true,
                margin: "sm",
              },
            ],
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "14px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#00B900",
            height: "sm",
            action: {
              type: "uri",
              label: "กรอกราคาที่จ่ายจริง",
              uri: actionUrl,
            },
          },
        ],
      },
    },
  };
}

export function buildActualConfirmedFlexMessage(session: ChargingSession) {
  const actionUrl = getLiffActionUrl();
  const costPerKmText =
    session.costPerKm !== null
      ? `${formatNumber(session.costPerKm)} บาท/กม.`
      : "รอรอบชาร์จถัดไปเพื่อคำนวณ";
  const distText =
    session.distanceSincePrevKm !== null
      ? `${formatInteger(session.distanceSincePrevKm)} กม.`
      : "รอบแรกของรถคันนี้";

  return {
    type: "flex",
    altText: `บันทึกยอดจ่ายจริง ${formatThb(session.actualCostThb)} บาท เรียบร้อยแล้ว!`,
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#0f172a",
        paddingAll: "16px",
        contents: [
          {
            type: "text",
            text: "✅ DooEV บันทึกยอดจ่ายจริงแล้ว",
            color: "#ffffff",
            weight: "bold",
            size: "md",
          },
          {
            type: "text",
            text: `${session.carBrand || ""} ${session.carModel || ""}`.trim(),
            color: "#94a3b8",
            size: "xs",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "16px",
        contents: [
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "ราคาที่จ่ายจริง", size: "sm", color: "#64748b" },
              {
                type: "text",
                text: `${formatThb(session.actualCostThb)} บาท`,
                size: "sm",
                weight: "bold",
                color: "#059669",
                align: "end",
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "พลังงานไฟที่ใช้จริง", size: "sm", color: "#64748b" },
              {
                type: "text",
                text: `${formatNumber(session.actualKwh)} kWh`,
                size: "sm",
                weight: "bold",
                color: "#0f172a",
                align: "end",
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "ระยะทางจากรอบก่อน", size: "sm", color: "#64748b" },
              {
                type: "text",
                text: distText,
                size: "sm",
                weight: "bold",
                color: "#0f172a",
                align: "end",
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              { type: "text", text: "เฉลี่ยค่าไฟต่อกม.", size: "sm", color: "#64748b" },
              {
                type: "text",
                text: costPerKmText,
                size: "sm",
                weight: "bold",
                color: "#0284c7",
                align: "end",
              },
            ],
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        paddingAll: "12px",
        contents: [
          {
            type: "button",
            style: "secondary",
            height: "sm",
            action: {
              type: "uri",
              label: "ดูประวัติการชาร์จทั้งหมด",
              uri: actionUrl,
            },
          },
        ],
      },
    },
  };
}

export async function sendActualCostFollowUpMessage(
  session: ChargingSession
): Promise<{
  sent: boolean;
  mode: "live" | "simulated";
  messagePreview: string;
  error?: string;
}> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
  const flexMessage = buildAskActualCostFlexMessage(session);
  const preview = `ประมาณการ ${formatThb(session.estimatedCostThb)} ฿ (${formatNumber(session.estimatedKwh)} kWh) — ชาร์จเสร็จแล้ว ราคาที่จ่ายจริงคือกี่บาท?`;

  const isDemoUser = session.lineUserId.startsWith("demo_");

  if (!token || isDemoUser) {
    await markSessionLinePrompt(session.id, true, "simulated");
    await logLineMessage({
      lineUserId: session.lineUserId,
      sessionId: session.id,
      direction: "outbound",
      mode: "simulated",
      messageType: "followup_ask_actual",
      payloadSummary: preview,
      rawPayload: flexMessage,
      status: "simulated",
    });
    return { sent: true, mode: "simulated", messagePreview: preview };
  }

  try {
    const res = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: session.lineUserId,
        messages: [flexMessage],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      await markSessionLinePrompt(session.id, false, "live");
      await logLineMessage({
        lineUserId: session.lineUserId,
        sessionId: session.id,
        direction: "outbound",
        mode: "live",
        messageType: "followup_ask_actual",
        payloadSummary: preview,
        rawPayload: flexMessage,
        status: "failed",
        errorMessage: `LINE API ${res.status}: ${errText}`,
      });
      return {
        sent: false,
        mode: "live",
        messagePreview: preview,
        error: `LINE API ${res.status}`,
      };
    }

    await markSessionLinePrompt(session.id, true, "live");
    await logLineMessage({
      lineUserId: session.lineUserId,
      sessionId: session.id,
      direction: "outbound",
      mode: "live",
      messageType: "followup_ask_actual",
      payloadSummary: preview,
      rawPayload: flexMessage,
      status: "sent",
    });
    return { sent: true, mode: "live", messagePreview: preview };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unknown LINE error";
    await markSessionLinePrompt(session.id, false, "live");
    await logLineMessage({
      lineUserId: session.lineUserId,
      sessionId: session.id,
      direction: "outbound",
      mode: "live",
      messageType: "followup_ask_actual",
      payloadSummary: preview,
      rawPayload: flexMessage,
      status: "failed",
      errorMessage: errMsg,
    });
    return {
      sent: false,
      mode: "live",
      messagePreview: preview,
      error: errMsg,
    };
  }
}

export async function replyLineMessage(
  replyToken: string,
  messages: unknown[]
): Promise<boolean> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
  if (!token || !replyToken) return false;

  const res = await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      replyToken,
      messages,
    }),
  });

  return res.ok;
}
