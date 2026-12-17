import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { calculateActualMetrics, round2 } from "./ev-calc";
import type {
  AdminCustomerSummary,
  CarModel,
  ChargingSession,
  LineMessageLog,
  UserProfile,
  UserVehicle,
  VehicleStats,
} from "./types";

interface DbAdapter {
  kind: "postgres" | "sqlite";
  all(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
  get(
    sql: string,
    params?: unknown[]
  ): Promise<Record<string, unknown> | undefined>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  exec(sql: string): Promise<void>;
}

declare global {
  var __dooevDbPromise: Promise<DbAdapter> | undefined;
}

function getPostgresUrl(): string | null {
  const url =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    "";
  return url.startsWith("postgres://") || url.startsWith("postgresql://")
    ? url
    : null;
}

function convertPlaceholdersToPg(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS car_models (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    battery_kwh DOUBLE PRECISION NOT NULL,
    range_km INTEGER,
    image_url TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    line_user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    picture_url TEXT,
    status_message TEXT,
    active_vehicle_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS user_vehicles (
    id TEXT PRIMARY KEY,
    line_user_id TEXT NOT NULL REFERENCES users(line_user_id) ON DELETE CASCADE,
    car_model_id TEXT NOT NULL REFERENCES car_models(id),
    nickname TEXT,
    license_plate TEXT,
    custom_battery_kwh DOUBLE PRECISION,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS charging_sessions (
    id TEXT PRIMARY KEY,
    line_user_id TEXT NOT NULL REFERENCES users(line_user_id) ON DELETE CASCADE,
    user_vehicle_id TEXT NOT NULL REFERENCES user_vehicles(id) ON DELETE CASCADE,
    car_model_id TEXT NOT NULL REFERENCES car_models(id),
    battery_kwh_snapshot DOUBLE PRECISION NOT NULL,
    start_percent DOUBLE PRECISION NOT NULL,
    target_percent DOUBLE PRECISION NOT NULL,
    price_per_kwh DOUBLE PRECISION NOT NULL,
    odometer_km DOUBLE PRECISION NOT NULL,
    previous_odometer_km DOUBLE PRECISION,
    distance_since_prev_km DOUBLE PRECISION,
    estimated_kwh DOUBLE PRECISION NOT NULL,
    estimated_cost_thb DOUBLE PRECISION NOT NULL,
    actual_cost_thb DOUBLE PRECISION,
    actual_kwh DOUBLE PRECISION,
    cost_per_km DOUBLE PRECISION,
    km_per_kwh DOUBLE PRECISION,
    station_name TEXT,
    note TEXT,
    status TEXT NOT NULL DEFAULT 'pending_actual',
    line_prompt_sent INTEGER NOT NULL DEFAULT 0,
    line_prompt_mode TEXT,
    created_at TEXT NOT NULL,
    actual_recorded_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS line_message_logs (
    id TEXT PRIMARY KEY,
    line_user_id TEXT NOT NULL,
    session_id TEXT,
    direction TEXT NOT NULL,
    mode TEXT NOT NULL,
    message_type TEXT NOT NULL,
    payload_summary TEXT NOT NULL,
    raw_payload TEXT,
    status TEXT NOT NULL,
    error_message TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON charging_sessions(line_user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_vehicle ON charging_sessions(user_vehicle_id, odometer_km ASC, created_at ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_user_vehicles_user ON user_vehicles(line_user_id)`,
];

const DEFAULT_CAR_MODELS = [
  {
    brand: "BYD",
    model: "ATTO 3 Extended Range",
    batteryKwh: 60.48,
    rangeKm: 480,
    imageUrl: "/cars/byd-atto-3.jpg",
  },
  {
    brand: "BYD",
    model: "Dolphin Extended Range",
    batteryKwh: 60.48,
    rangeKm: 490,
    imageUrl: "/cars/byd-dolphin-ext.jpg",
  },
  {
    brand: "BYD",
    model: "Dolphin Standard Range",
    batteryKwh: 44.9,
    rangeKm: 410,
    imageUrl: "/cars/byd-dolphin-std.jpg",
  },
  {
    brand: "BYD",
    model: "SEAL Performance AWD",
    batteryKwh: 82.56,
    rangeKm: 580,
    imageUrl: "/cars/byd-seal.jpg",
  },
  {
    brand: "Tesla",
    model: "Model 3 Highland RWD",
    batteryKwh: 60.0,
    rangeKm: 513,
    imageUrl: "/cars/tesla-model-3.jpg",
  },
  {
    brand: "Tesla",
    model: "Model Y Long Range",
    batteryKwh: 75.0,
    rangeKm: 533,
    imageUrl: "/cars/tesla-model-y.jpg",
  },
  {
    brand: "ORA",
    model: "Good Cat 500 Ultra",
    batteryKwh: 63.1,
    rangeKm: 500,
    imageUrl: "/cars/ora-good-cat.jpg",
  },
  {
    brand: "MG",
    model: "MG4 Electric X",
    batteryKwh: 51.0,
    rangeKm: 425,
    imageUrl: "/cars/mg4-electric.jpg",
  },
  {
    brand: "Deepal",
    model: "S07",
    batteryKwh: 66.8,
    rangeKm: 485,
    imageUrl: "/cars/deepal-s07.jpg",
  },
  {
    brand: "NETA",
    model: "NETA V-II",
    batteryKwh: 36.1,
    rangeKm: 382,
    imageUrl: "/cars/neta-v-ii.jpg",
  },
  {
    brand: "AION",
    model: "Y Plus 490 Premium",
    batteryKwh: 63.2,
    rangeKm: 490,
    imageUrl: "/cars/aion-y-plus.jpg",
  },
  {
    brand: "Volvo",
    model: "EX30 Single Motor Extended",
    batteryKwh: 69.0,
    rangeKm: 480,
    imageUrl: "/cars/volvo-ex30.jpg",
  },
];

async function createAdapter(): Promise<DbAdapter> {
  const pgUrl = getPostgresUrl();

  let adapter: DbAdapter;

  if (pgUrl) {
    const sql = neon(pgUrl);
    adapter = {
      kind: "postgres",
      async all(text, params = []) {
        const res = await sql.query(convertPlaceholdersToPg(text), params);
        return res as Record<string, unknown>[];
      },
      async get(text, params = []) {
        const res = await sql.query(convertPlaceholdersToPg(text), params);
        return (res as Record<string, unknown>[])[0];
      },
      async run(text, params = []) {
        const pgSql = convertPlaceholdersToPg(text);
        const res = await sql.query(pgSql, params, { fullResults: true });
        return { changes: Number(res.rowCount ?? 0) };
      },
      async exec(text) {
        await sql.query(text);
      },
    };
  } else {
    const { DatabaseSync } = await import("node:sqlite");
    const dbPath =
      process.env.DATABASE_PATH ||
      (process.env.VERCEL
        ? "/tmp/dooev.db"
        : path.join(process.cwd(), "data", "dooev.db"));

    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");

    adapter = {
      kind: "sqlite",
      async all(text, params = []) {
        return db.prepare(text).all(...params);
      },
      async get(text, params = []) {
        return db.prepare(text).get(...params);
      },
      async run(text, params = []) {
        const res = db.prepare(text).run(...params);
        return { changes: Number(res.changes ?? 0) };
      },
      async exec(text) {
        db.exec(text);
      },
    };
  }

  for (const stmt of SCHEMA_STATEMENTS) {
    await adapter.exec(stmt);
  }

  const cntRow = await adapter.get("SELECT COUNT(*) as cnt FROM car_models");
  if (!cntRow || Number(cntRow.cnt) === 0) {
    const now = new Date().toISOString();
    for (const car of DEFAULT_CAR_MODELS) {
      await adapter.run(
        `INSERT INTO car_models (id, brand, model, battery_kwh, range_km, image_url, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          crypto.randomUUID(),
          car.brand,
          car.model,
          car.batteryKwh,
          car.rangeKm,
          car.imageUrl,
          now,
          now,
        ]
      );
    }
  } else {
    // Upgrade legacy seeded SVG placeholder paths to real car photos without touching custom admin uploads
    const now = new Date().toISOString();
    for (const car of DEFAULT_CAR_MODELS) {
      await adapter.run(
        `UPDATE car_models
         SET image_url = ?, updated_at = ?
         WHERE brand = ? AND model = ? AND (image_url IS NULL OR image_url LIKE '/cars/ev-%.svg')`,
        [car.imageUrl, now, car.brand, car.model]
      );
    }
  }

  return adapter;
}

function getDb(): Promise<DbAdapter> {
  if (!globalThis.__dooevDbPromise) {
    globalThis.__dooevDbPromise = createAdapter().catch((err) => {
      globalThis.__dooevDbPromise = undefined;
      throw err;
    });
  }
  return globalThis.__dooevDbPromise;
}

// ==========================================
// Car Models CRUD
// ==========================================

function mapCarModel(row: Record<string, unknown>): CarModel {
  return {
    id: String(row.id),
    brand: String(row.brand),
    model: String(row.model),
    batteryKwh: Number(row.battery_kwh),
    rangeKm:
      row.range_km !== null && row.range_km !== undefined
        ? Number(row.range_km)
        : null,
    imageUrl: row.image_url ? String(row.image_url) : null,
    isActive: Number(row.is_active) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listCarModels(
  includeInactive = false
): Promise<CarModel[]> {
  const db = await getDb();
  const sql = includeInactive
    ? "SELECT * FROM car_models ORDER BY brand ASC, model ASC"
    : "SELECT * FROM car_models WHERE is_active = 1 ORDER BY brand ASC, model ASC";
  const rows = await db.all(sql);
  return rows.map(mapCarModel);
}

export async function getCarModelById(id: string): Promise<CarModel | null> {
  const db = await getDb();
  const row = await db.get("SELECT * FROM car_models WHERE id = ?", [id]);
  return row ? mapCarModel(row) : null;
}

export async function createCarModel(data: {
  brand: string;
  model: string;
  batteryKwh: number;
  rangeKm?: number | null;
  imageUrl?: string | null;
}): Promise<CarModel> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO car_models (id, brand, model, battery_kwh, range_km, image_url, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      id,
      data.brand.trim(),
      data.model.trim(),
      Number(data.batteryKwh),
      data.rangeKm ? Number(data.rangeKm) : null,
      data.imageUrl || null,
      now,
      now,
    ]
  );
  return (await getCarModelById(id))!;
}

export async function updateCarModel(
  id: string,
  data: {
    brand?: string;
    model?: string;
    batteryKwh?: number;
    rangeKm?: number | null;
    imageUrl?: string | null;
    isActive?: boolean;
  }
): Promise<CarModel | null> {
  const db = await getDb();
  const existing = await getCarModelById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  await db.run(
    `UPDATE car_models
     SET brand = ?, model = ?, battery_kwh = ?, range_km = ?, image_url = ?, is_active = ?, updated_at = ?
     WHERE id = ?`,
    [
      data.brand !== undefined ? data.brand.trim() : existing.brand,
      data.model !== undefined ? data.model.trim() : existing.model,
      data.batteryKwh !== undefined
        ? Number(data.batteryKwh)
        : existing.batteryKwh,
      data.rangeKm !== undefined
        ? data.rangeKm
          ? Number(data.rangeKm)
          : null
        : existing.rangeKm,
      data.imageUrl !== undefined ? data.imageUrl : existing.imageUrl,
      data.isActive !== undefined
        ? data.isActive
          ? 1
          : 0
        : existing.isActive
          ? 1
          : 0,
      now,
      id,
    ]
  );
  return getCarModelById(id);
}

export async function deleteCarModel(
  id: string
): Promise<{ deleted: boolean; archived: boolean }> {
  const db = await getDb();
  const usage = await db.get(
    "SELECT COUNT(*) as cnt FROM user_vehicles WHERE car_model_id = ?",
    [id]
  );

  if (usage && Number(usage.cnt) > 0) {
    await db.run(
      "UPDATE car_models SET is_active = 0, updated_at = ? WHERE id = ?",
      [new Date().toISOString(), id]
    );
    return { deleted: false, archived: true };
  }

  const res = await db.run("DELETE FROM car_models WHERE id = ?", [id]);
  return { deleted: res.changes > 0, archived: false };
}

// ==========================================
// Users & Vehicles
// ==========================================

function mapUser(row: Record<string, unknown>): UserProfile {
  return {
    lineUserId: String(row.line_user_id),
    displayName: String(row.display_name),
    pictureUrl: row.picture_url ? String(row.picture_url) : null,
    statusMessage: row.status_message ? String(row.status_message) : null,
    activeVehicleId: row.active_vehicle_id
      ? String(row.active_vehicle_id)
      : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function upsertUser(profile: {
  lineUserId: string;
  displayName: string;
  pictureUrl?: string | null;
  statusMessage?: string | null;
}): Promise<UserProfile> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await db.get("SELECT * FROM users WHERE line_user_id = ?", [
    profile.lineUserId,
  ]);

  if (existing) {
    await db.run(
      `UPDATE users
       SET display_name = ?, picture_url = COALESCE(?, picture_url), status_message = COALESCE(?, status_message), updated_at = ?
       WHERE line_user_id = ?`,
      [
        profile.displayName || String(existing.display_name),
        profile.pictureUrl ?? null,
        profile.statusMessage ?? null,
        now,
        profile.lineUserId,
      ]
    );
  } else {
    await db.run(
      `INSERT INTO users (line_user_id, display_name, picture_url, status_message, active_vehicle_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?)`,
      [
        profile.lineUserId,
        profile.displayName || "ผู้ใช้ EV",
        profile.pictureUrl ?? null,
        profile.statusMessage ?? null,
        now,
        now,
      ]
    );
  }

  const updated = await db.get("SELECT * FROM users WHERE line_user_id = ?", [
    profile.lineUserId,
  ]);
  return mapUser(updated!);
}

export async function getUserById(
  lineUserId: string
): Promise<UserProfile | null> {
  const db = await getDb();
  const row = await db.get("SELECT * FROM users WHERE line_user_id = ?", [
    lineUserId,
  ]);
  return row ? mapUser(row) : null;
}

function mapUserVehicle(row: Record<string, unknown>): UserVehicle {
  const batteryKwh = Number(row.battery_kwh);
  const customBatteryKwh =
    row.custom_battery_kwh !== null && row.custom_battery_kwh !== undefined
      ? Number(row.custom_battery_kwh)
      : null;

  return {
    id: String(row.id),
    lineUserId: String(row.line_user_id),
    carModelId: String(row.car_model_id),
    nickname: row.nickname ? String(row.nickname) : null,
    licensePlate: row.license_plate ? String(row.license_plate) : null,
    customBatteryKwh,
    createdAt: String(row.created_at),
    brand: String(row.brand),
    model: String(row.model),
    batteryKwh,
    rangeKm:
      row.range_km !== null && row.range_km !== undefined
        ? Number(row.range_km)
        : null,
    imageUrl: row.image_url ? String(row.image_url) : null,
    effectiveBatteryKwh: customBatteryKwh ?? batteryKwh,
  };
}

export async function listUserVehicles(
  lineUserId: string
): Promise<UserVehicle[]> {
  const db = await getDb();
  const rows = await db.all(
    `SELECT uv.*, cm.brand, cm.model, cm.battery_kwh, cm.range_km, cm.image_url
     FROM user_vehicles uv
     JOIN car_models cm ON cm.id = uv.car_model_id
     WHERE uv.line_user_id = ?
     ORDER BY uv.created_at DESC`,
    [lineUserId]
  );
  return rows.map(mapUserVehicle);
}

export async function getUserVehicleById(
  vehicleId: string
): Promise<UserVehicle | null> {
  const db = await getDb();
  const row = await db.get(
    `SELECT uv.*, cm.brand, cm.model, cm.battery_kwh, cm.range_km, cm.image_url
     FROM user_vehicles uv
     JOIN car_models cm ON cm.id = uv.car_model_id
     WHERE uv.id = ?`,
    [vehicleId]
  );
  return row ? mapUserVehicle(row) : null;
}

export async function addOrSelectUserVehicle(params: {
  lineUserId: string;
  carModelId: string;
  nickname?: string | null;
  licensePlate?: string | null;
  customBatteryKwh?: number | null;
  setAsActive?: boolean;
}): Promise<UserVehicle> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.run(
    `INSERT INTO user_vehicles (id, line_user_id, car_model_id, nickname, license_plate, custom_battery_kwh, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      params.lineUserId,
      params.carModelId,
      params.nickname?.trim() || null,
      params.licensePlate?.trim() || null,
      params.customBatteryKwh ? Number(params.customBatteryKwh) : null,
      now,
    ]
  );

  if (params.setAsActive !== false) {
    await db.run(
      "UPDATE users SET active_vehicle_id = ?, updated_at = ? WHERE line_user_id = ?",
      [id, now, params.lineUserId]
    );
  }

  return (await getUserVehicleById(id))!;
}

export async function setActiveUserVehicle(
  lineUserId: string,
  vehicleId: string
): Promise<boolean> {
  const db = await getDb();
  const owns = await db.get(
    "SELECT id FROM user_vehicles WHERE id = ? AND line_user_id = ?",
    [vehicleId, lineUserId]
  );
  if (!owns) return false;

  await db.run(
    "UPDATE users SET active_vehicle_id = ?, updated_at = ? WHERE line_user_id = ?",
    [vehicleId, new Date().toISOString(), lineUserId]
  );
  return true;
}

// ==========================================
// Charging Sessions
// ==========================================

function mapSession(row: Record<string, unknown>): ChargingSession {
  return {
    id: String(row.id),
    lineUserId: String(row.line_user_id),
    userVehicleId: String(row.user_vehicle_id),
    carModelId: String(row.car_model_id),
    batteryKwhSnapshot: Number(row.battery_kwh_snapshot),
    startPercent: Number(row.start_percent),
    targetPercent: Number(row.target_percent),
    pricePerKwh: Number(row.price_per_kwh),
    odometerKm: Number(row.odometer_km),
    previousOdometerKm:
      row.previous_odometer_km !== null &&
      row.previous_odometer_km !== undefined
        ? Number(row.previous_odometer_km)
        : null,
    distanceSincePrevKm:
      row.distance_since_prev_km !== null &&
      row.distance_since_prev_km !== undefined
        ? Number(row.distance_since_prev_km)
        : null,
    estimatedKwh: Number(row.estimated_kwh),
    estimatedCostThb: Number(row.estimated_cost_thb),
    actualCostThb:
      row.actual_cost_thb !== null && row.actual_cost_thb !== undefined
        ? Number(row.actual_cost_thb)
        : null,
    actualKwh:
      row.actual_kwh !== null && row.actual_kwh !== undefined
        ? Number(row.actual_kwh)
        : null,
    costPerKm:
      row.cost_per_km !== null && row.cost_per_km !== undefined
        ? Number(row.cost_per_km)
        : null,
    kmPerKwh:
      row.km_per_kwh !== null && row.km_per_kwh !== undefined
        ? Number(row.km_per_kwh)
        : null,
    stationName: row.station_name ? String(row.station_name) : null,
    note: row.note ? String(row.note) : null,
    status: String(row.status) as "pending_actual" | "completed",
    linePromptSent: Number(row.line_prompt_sent) === 1,
    linePromptMode: row.line_prompt_mode
      ? (String(row.line_prompt_mode) as "live" | "simulated" | "skipped")
      : null,
    createdAt: String(row.created_at),
    actualRecordedAt: row.actual_recorded_at
      ? String(row.actual_recorded_at)
      : null,
    carBrand: row.car_brand ? String(row.car_brand) : undefined,
    carModel: row.car_model ? String(row.car_model) : undefined,
    carImageUrl: row.car_image_url ? String(row.car_image_url) : null,
    vehicleNickname: row.vehicle_nickname ? String(row.vehicle_nickname) : null,
    licensePlate: row.license_plate ? String(row.license_plate) : null,
    userDisplayName: row.user_display_name
      ? String(row.user_display_name)
      : undefined,
    userPictureUrl: row.user_picture_url ? String(row.user_picture_url) : null,
  };
}

export async function recalculateVehicleSessions(userVehicleId: string) {
  const db = await getDb();
  const rows = await db.all(
    `SELECT * FROM charging_sessions
     WHERE user_vehicle_id = ?
     ORDER BY odometer_km ASC, created_at ASC`,
    [userVehicleId]
  );

  let prevOdo: number | null = null;
  for (const row of rows) {
    const odo = Number(row.odometer_km);
    const dist =
      prevOdo !== null && odo > prevOdo ? round2(odo - prevOdo) : null;

    let actualKwh: number | null =
      row.actual_kwh !== null && row.actual_kwh !== undefined
        ? Number(row.actual_kwh)
        : null;
    let costPerKm: number | null = null;
    let kmPerKwh: number | null = null;

    if (row.actual_cost_thb !== null && row.actual_cost_thb !== undefined) {
      const metrics = calculateActualMetrics({
        actualCostThb: Number(row.actual_cost_thb),
        pricePerKwh: Number(row.price_per_kwh),
        actualKwhOverride: actualKwh,
        distanceSincePrevKm: dist,
      });
      actualKwh = metrics.actualKwh;
      costPerKm = metrics.costPerKm;
      kmPerKwh = metrics.kmPerKwh;
    }

    await db.run(
      `UPDATE charging_sessions
       SET previous_odometer_km = ?, distance_since_prev_km = ?, actual_kwh = ?, cost_per_km = ?, km_per_kwh = ?
       WHERE id = ?`,
      [prevOdo, dist, actualKwh, costPerKm, kmPerKwh, String(row.id)]
    );
    prevOdo = odo;
  }
}

export async function createChargingSession(params: {
  lineUserId: string;
  userVehicleId: string;
  carModelId: string;
  batteryKwhSnapshot: number;
  startPercent: number;
  targetPercent: number;
  pricePerKwh: number;
  odometerKm: number;
  estimatedKwh: number;
  estimatedCostThb: number;
  stationName?: string | null;
  note?: string | null;
}): Promise<ChargingSession> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.run(
    `INSERT INTO charging_sessions (
      id, line_user_id, user_vehicle_id, car_model_id, battery_kwh_snapshot,
      start_percent, target_percent, price_per_kwh, odometer_km,
      estimated_kwh, estimated_cost_thb, station_name, note, status,
      line_prompt_sent, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_actual', 0, ?)`,
    [
      id,
      params.lineUserId,
      params.userVehicleId,
      params.carModelId,
      params.batteryKwhSnapshot,
      params.startPercent,
      params.targetPercent,
      params.pricePerKwh,
      params.odometerKm,
      params.estimatedKwh,
      params.estimatedCostThb,
      params.stationName?.trim() || null,
      params.note?.trim() || null,
      now,
    ]
  );

  await recalculateVehicleSessions(params.userVehicleId);
  return (await getChargingSessionById(id))!;
}

export async function markSessionLinePrompt(
  sessionId: string,
  sent: boolean,
  mode: "live" | "simulated" | "skipped"
) {
  const db = await getDb();
  await db.run(
    "UPDATE charging_sessions SET line_prompt_sent = ?, line_prompt_mode = ? WHERE id = ?",
    [sent ? 1 : 0, mode, sessionId]
  );
}

export async function recordActualCost(params: {
  sessionId: string;
  actualCostThb: number;
  actualKwhOverride?: number | null;
  note?: string | null;
}): Promise<ChargingSession | null> {
  const db = await getDb();
  const existing = await getChargingSessionById(params.sessionId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const metrics = calculateActualMetrics({
    actualCostThb: params.actualCostThb,
    pricePerKwh: existing.pricePerKwh,
    actualKwhOverride: params.actualKwhOverride,
    distanceSincePrevKm: existing.distanceSincePrevKm,
  });

  await db.run(
    `UPDATE charging_sessions
     SET actual_cost_thb = ?, actual_kwh = ?, cost_per_km = ?, km_per_kwh = ?,
         note = COALESCE(?, note), status = 'completed', actual_recorded_at = ?
     WHERE id = ?`,
    [
      round2(params.actualCostThb),
      metrics.actualKwh,
      metrics.costPerKm,
      metrics.kmPerKwh,
      params.note !== undefined ? params.note?.trim() || null : null,
      now,
      params.sessionId,
    ]
  );

  await recalculateVehicleSessions(existing.userVehicleId);
  return getChargingSessionById(params.sessionId);
}

export async function getChargingSessionById(
  id: string
): Promise<ChargingSession | null> {
  const db = await getDb();
  const row = await db.get(
    `SELECT cs.*, cm.brand as car_brand, cm.model as car_model, cm.image_url as car_image_url,
            uv.nickname as vehicle_nickname, uv.license_plate as license_plate,
            u.display_name as user_display_name, u.picture_url as user_picture_url
     FROM charging_sessions cs
     JOIN car_models cm ON cm.id = cs.car_model_id
     JOIN user_vehicles uv ON uv.id = cs.user_vehicle_id
     JOIN users u ON u.line_user_id = cs.line_user_id
     WHERE cs.id = ?`,
    [id]
  );
  return row ? mapSession(row) : null;
}

export async function getLatestPendingSessionForUser(
  lineUserId: string
): Promise<ChargingSession | null> {
  const db = await getDb();
  const row = await db.get(
    `SELECT cs.*, cm.brand as car_brand, cm.model as car_model, cm.image_url as car_image_url,
            uv.nickname as vehicle_nickname, uv.license_plate as license_plate,
            u.display_name as user_display_name, u.picture_url as user_picture_url
     FROM charging_sessions cs
     JOIN car_models cm ON cm.id = cs.car_model_id
     JOIN user_vehicles uv ON uv.id = cs.user_vehicle_id
     JOIN users u ON u.line_user_id = cs.line_user_id
     WHERE cs.line_user_id = ? AND cs.status = 'pending_actual'
     ORDER BY cs.created_at DESC
     LIMIT 1`,
    [lineUserId]
  );
  return row ? mapSession(row) : null;
}

export async function listChargingSessions(filters: {
  lineUserId?: string;
  userVehicleId?: string;
  limit?: number;
}): Promise<ChargingSession[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: unknown[] = [];

  if (filters.lineUserId) {
    where.push("cs.line_user_id = ?");
    params.push(filters.lineUserId);
  }
  if (filters.userVehicleId) {
    where.push("cs.user_vehicle_id = ?");
    params.push(filters.userVehicleId);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const limitClause = filters.limit ? `LIMIT ${Number(filters.limit)}` : "";

  const rows = await db.all(
    `SELECT cs.*, cm.brand as car_brand, cm.model as car_model, cm.image_url as car_image_url,
            uv.nickname as vehicle_nickname, uv.license_plate as license_plate,
            u.display_name as user_display_name, u.picture_url as user_picture_url
     FROM charging_sessions cs
     JOIN car_models cm ON cm.id = cs.car_model_id
     JOIN user_vehicles uv ON uv.id = cs.user_vehicle_id
     JOIN users u ON u.line_user_id = cs.line_user_id
     ${whereClause}
     ORDER BY cs.created_at DESC
     ${limitClause}`,
    params
  );

  return rows.map(mapSession);
}

export async function deleteChargingSession(
  sessionId: string,
  lineUserId?: string
): Promise<boolean> {
  const db = await getDb();
  const existing = await getChargingSessionById(sessionId);
  if (!existing) return false;
  if (lineUserId && existing.lineUserId !== lineUserId) return false;

  const res = await db.run("DELETE FROM charging_sessions WHERE id = ?", [
    sessionId,
  ]);
  if (res.changes > 0) {
    await recalculateVehicleSessions(existing.userVehicleId);
    return true;
  }
  return false;
}

export async function getVehicleStats(
  lineUserId: string,
  userVehicleId?: string | null
): Promise<VehicleStats> {
  const sessions = await listChargingSessions({
    lineUserId,
    userVehicleId: userVehicleId || undefined,
  });

  let totalEstimatedCostThb = 0;
  let totalActualCostThb = 0;
  let totalActualKwh = 0;
  let totalDistanceKm = 0;
  let costForDistanceLegs = 0;
  let kwhForDistanceLegs = 0;
  let completedSessions = 0;
  let pendingSessions = 0;
  let latestOdometerKm: number | null = null;

  for (const s of sessions) {
    totalEstimatedCostThb += s.estimatedCostThb;
    if (latestOdometerKm === null || s.odometerKm > latestOdometerKm) {
      latestOdometerKm = s.odometerKm;
    }

    if (s.status === "completed" && s.actualCostThb !== null) {
      completedSessions++;
      totalActualCostThb += s.actualCostThb;
      totalActualKwh += s.actualKwh ?? 0;

      if (s.distanceSincePrevKm && s.distanceSincePrevKm > 0) {
        totalDistanceKm += s.distanceSincePrevKm;
        costForDistanceLegs += s.actualCostThb;
        kwhForDistanceLegs += s.actualKwh ?? 0;
      }
    } else {
      pendingSessions++;
    }
  }

  return {
    totalSessions: sessions.length,
    completedSessions,
    pendingSessions,
    totalEstimatedCostThb: round2(totalEstimatedCostThb),
    totalActualCostThb: round2(totalActualCostThb),
    totalActualKwh: round2(totalActualKwh),
    totalDistanceKm: round2(totalDistanceKm),
    avgCostPerKm:
      totalDistanceKm > 0 ? round2(costForDistanceLegs / totalDistanceKm) : null,
    avgKmPerKwh:
      kwhForDistanceLegs > 0 && totalDistanceKm > 0
        ? round2(totalDistanceKm / kwhForDistanceLegs)
        : null,
    latestOdometerKm,
  };
}

// ==========================================
// LINE Message Logs
// ==========================================

export async function logLineMessage(params: {
  lineUserId: string;
  sessionId?: string | null;
  direction: "outbound" | "inbound";
  mode: "live" | "simulated";
  messageType: string;
  payloadSummary: string;
  rawPayload?: unknown;
  status: "sent" | "simulated" | "received" | "failed";
  errorMessage?: string | null;
}): Promise<LineMessageLog> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const rawStr =
    params.rawPayload !== undefined
      ? typeof params.rawPayload === "string"
        ? params.rawPayload
        : JSON.stringify(params.rawPayload)
      : null;

  await db.run(
    `INSERT INTO line_message_logs (
      id, line_user_id, session_id, direction, mode, message_type,
      payload_summary, raw_payload, status, error_message, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      params.lineUserId,
      params.sessionId ?? null,
      params.direction,
      params.mode,
      params.messageType,
      params.payloadSummary,
      rawStr,
      params.status,
      params.errorMessage ?? null,
      now,
    ]
  );

  return {
    id,
    lineUserId: params.lineUserId,
    sessionId: params.sessionId ?? null,
    direction: params.direction,
    mode: params.mode,
    messageType: params.messageType,
    payloadSummary: params.payloadSummary,
    rawPayload: rawStr,
    status: params.status,
    errorMessage: params.errorMessage ?? null,
    createdAt: now,
  };
}

export async function listLineMessageLogs(
  limit = 50
): Promise<LineMessageLog[]> {
  const db = await getDb();
  const rows = await db.all(
    `SELECT l.*, u.display_name as user_display_name
     FROM line_message_logs l
     LEFT JOIN users u ON u.line_user_id = l.line_user_id
     ORDER BY l.created_at DESC
     LIMIT ?`,
    [limit]
  );

  return rows.map((row) => ({
    id: String(row.id),
    lineUserId: String(row.line_user_id),
    sessionId: row.session_id ? String(row.session_id) : null,
    direction: String(row.direction) as "outbound" | "inbound",
    mode: String(row.mode) as "live" | "simulated",
    messageType: String(row.message_type),
    payloadSummary: String(row.payload_summary),
    rawPayload: row.raw_payload ? String(row.raw_payload) : null,
    status: String(row.status) as "sent" | "simulated" | "received" | "failed",
    errorMessage: row.error_message ? String(row.error_message) : null,
    createdAt: String(row.created_at),
    userDisplayName: row.user_display_name
      ? String(row.user_display_name)
      : undefined,
  }));
}

// ==========================================
// Admin Analytics & Customer Summaries
// ==========================================

export async function getAdminOverview() {
  const db = await getDb();
  const [userRow, carRow, sessionAgg] = await Promise.all([
    db.get("SELECT COUNT(*) as cnt FROM users"),
    db.get("SELECT COUNT(*) as cnt FROM car_models WHERE is_active = 1"),
    db.get(
      `SELECT
         COUNT(*) as total_sessions,
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_sessions,
         SUM(CASE WHEN status = 'pending_actual' THEN 1 ELSE 0 END) as pending_sessions,
         COALESCE(SUM(actual_cost_thb), 0) as total_actual_cost,
         COALESCE(SUM(actual_kwh), 0) as total_actual_kwh,
         COALESCE(SUM(CASE WHEN status = 'completed' AND distance_since_prev_km > 0 THEN distance_since_prev_km ELSE 0 END), 0) as total_distance,
         COALESCE(SUM(CASE WHEN status = 'completed' AND distance_since_prev_km > 0 THEN actual_cost_thb ELSE 0 END), 0) as leg_cost
       FROM charging_sessions`
    ),
  ]);

  const totalDistance = Number(sessionAgg?.total_distance || 0);
  const legCost = Number(sessionAgg?.leg_cost || 0);

  return {
    totalUsers: Number(userRow?.cnt || 0),
    totalActiveCars: Number(carRow?.cnt || 0),
    totalSessions: Number(sessionAgg?.total_sessions || 0),
    completedSessions: Number(sessionAgg?.completed_sessions || 0),
    pendingSessions: Number(sessionAgg?.pending_sessions || 0),
    totalActualCostThb: round2(Number(sessionAgg?.total_actual_cost || 0)),
    totalActualKwh: round2(Number(sessionAgg?.total_actual_kwh || 0)),
    totalDistanceKm: round2(totalDistance),
    avgCostPerKm: totalDistance > 0 ? round2(legCost / totalDistance) : null,
  };
}

export async function listAdminCustomers(): Promise<AdminCustomerSummary[]> {
  const db = await getDb();
  const users = await db.all("SELECT * FROM users ORDER BY updated_at DESC");

  return Promise.all(
    users.map(async (u) => {
      const lineUserId = String(u.line_user_id);
      const [vehicles, stats, latestSession] = await Promise.all([
        listUserVehicles(lineUserId),
        getVehicleStats(lineUserId),
        db.get(
          "SELECT created_at FROM charging_sessions WHERE line_user_id = ? ORDER BY created_at DESC LIMIT 1",
          [lineUserId]
        ),
      ]);

      const activeVehicle =
        vehicles.find((v) => v.id === String(u.active_vehicle_id || "")) ||
        vehicles[0] ||
        null;

      return {
        lineUserId,
        displayName: String(u.display_name),
        pictureUrl: u.picture_url ? String(u.picture_url) : null,
        createdAt: String(u.created_at),
        updatedAt: String(u.updated_at),
        activeCarLabel: activeVehicle
          ? `${activeVehicle.brand} ${activeVehicle.model} (${activeVehicle.effectiveBatteryKwh} kWh)`
          : null,
        activeCarImageUrl: activeVehicle?.imageUrl ?? null,
        vehicleCount: vehicles.length,
        sessionCount: stats.totalSessions,
        completedSessionCount: stats.completedSessions,
        totalActualCostThb: stats.totalActualCostThb,
        totalActualKwh: stats.totalActualKwh,
        totalDistanceKm: stats.totalDistanceKm,
        avgCostPerKm: stats.avgCostPerKm,
        lastSessionAt: latestSession?.created_at
          ? String(latestSession.created_at)
          : null,
      };
    })
  );
}
