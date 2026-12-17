"use client";

export interface LiffIdentity {
  lineUserId: string;
  displayName: string;
  pictureUrl: string | null;
  statusMessage: string | null;
  isDemo: boolean;
  isInClient: boolean;
}

const DEMO_STORAGE_KEY = "ev_charge_demo_user_id";

function getOrCreateDemoIdentity(): LiffIdentity {
  let demoId = "demo_ev_driver_01";
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (saved) {
      demoId = saved;
    } else {
      demoId = `demo_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(DEMO_STORAGE_KEY, demoId);
    }
  }

  return {
    lineUserId: demoId,
    displayName: "ผู้ใช้ EV (โหมดทดสอบ)",
    pictureUrl: null,
    statusMessage: "โหมดทดสอบไม่ต้องล็อกอิน LINE",
    isDemo: true,
    isInClient: false,
  };
}

export async function initLiffIdentity(): Promise<LiffIdentity> {
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID?.trim();

  if (!liffId) {
    return getOrCreateDemoIdentity();
  }

  try {
    const liffModule = await import("@line/liff");
    const liff = liffModule.default;

    await liff.init({ liffId });

    if (!liff.isLoggedIn()) {
      liff.login();
      // While redirecting, return demo fallback to avoid crash
      return getOrCreateDemoIdentity();
    }

    const profile = await liff.getProfile();
    return {
      lineUserId: profile.userId,
      displayName: profile.displayName || "ผู้ใช้ LINE EV",
      pictureUrl: profile.pictureUrl || null,
      statusMessage: profile.statusMessage || null,
      isDemo: false,
      isInClient: liff.isInClient(),
    };
  } catch (err) {
    console.warn("LIFF init fallback to demo mode:", err);
    return getOrCreateDemoIdentity();
  }
}
