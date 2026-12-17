import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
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

const DB_PATH =
  process.env.DATABASE_PATH || path.join(process.cwd(), "data", "ev-charge.db");

declare global {
  var __evChargeDb: DatabaseSync | undefined;
}

function getDb(): DatabaseSync {
  if (globalThis.__evChargeDb) {
    return globalThis.__evChargeDb;
  }

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  initializeSchema(db);
  seedDefaultCarModels(db);

  globalThis.__evChargeDb = db;
  return db;
}

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS car_models (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      battery_kwh REAL NOT NULL,
      range_km INTEGER,
      image_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      line_user_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      picture_url TEXT,
      status_message TEXT,
      active_vehicle_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_vehicles (
      id TEXT PRIMARY KEY,
      line_user_id TEXT NOT NULL,
      car_model_id TEXT NOT NULL,
      nickname TEXT,
      license_plate TEXT,
      custom_battery_kwh REAL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (line_user_id) REFERENCES users(line_user_id) ON DELETE CASCADE,
      FOREIGN KEY (car_model_id) REFERENCES car_models(id)
    );

    CREATE TABLE IF NOT EXISTS charging_sessions (
      id TEXT PRIMARY KEY,
      line_user_id TEXT NOT NULL,
      user_vehicle_id TEXT NOT NULL,
      car_model_id TEXT NOT NULL,
      battery_kwh_snapshot REAL NOT NULL,
      start_percent REAL NOT NULL,
      target_percent REAL NOT NULL,
      price_per_kwh REAL NOT NULL,
      odometer_km REAL NOT NULL,
      previous_odometer_km REAL,
      distance_since_prev_km REAL,
      estimated_kwh REAL NOT NULL,
      estimated_cost_thb REAL NOT NULL,
      actual_cost_thb REAL,
      actual_kwh REAL,
      cost_per_km REAL,
      km_per_kwh REAL,
      station_name TEXT,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'pending_actual',
      line_prompt_sent INTEGER NOT NULL DEFAULT 0,
      line_prompt_mode TEXT,
      created_at TEXT NOT NULL,
      actual_recorded_at TEXT,
      FOREIGN KEY (line_user_id) REFERENCES users(line_user_id) ON DELETE CASCADE,
      FOREIGN KEY (user_vehicle_id) REFERENCES user_vehicles(id) ON DELETE CASCADE,
      FOREIGN KEY (car_model_id) REFERENCES car_models(id)
    );

    CREATE TABLE IF NOT EXISTS line_message_logs (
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
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON charging_sessions(line_user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_sessions_vehicle ON charging_sessions(user_vehicle_id, odometer_km ASC, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_user_vehicles_user ON user_vehicles(line_user_id);
  `);
}

function seedDefaultCarModels(db: DatabaseSync) {
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM car_models")
    .get() as { cnt: number };
  if (row && row.cnt > 0) return;

  const now = new Date().toISOString();
  const defaults = [
    {
      brand: "BYD",
      model: "ATTO 3 Extended Range",
      batteryKwh: 60.48,
      rangeKm: 480,
      imageUrl: "/cars/ev-suv-emerald.svg",
    },
    {
      brand: "BYD",
      model: "Dolphin Extended Range",
      batteryKwh: 60.48,
      rangeKm: 490,
      imageUrl: "/cars/ev-hatch-teal.svg",
    },
    {
      brand: "BYD",
      model: "Dolphin Standard Range",
      batteryKwh: 44.9,
      rangeKm: 410,
      imageUrl: "/cars/ev-hatch-sky.svg",
    },
    {
      brand: "BYD",
      model: "SEAL Performance AWD",
      batteryKwh: 82.56,
      rangeKm: 580,
      imageUrl: "/cars/ev-sedan-blue.svg",
    },
    {
      brand: "Tesla",
      model: "Model 3 Highland RWD",
      batteryKwh: 60.0,
      rangeKm: 513,
      imageUrl: "/cars/ev-sedan-slate.svg",
    },
    {
      brand: "Tesla",
      model: "Model Y Long Range",
      batteryKwh: 75.0,
      rangeKm: 533,
      imageUrl: "/cars/ev-suv-slate.svg",
    },
    {
      brand: "ORA",
      model: "Good Cat 500 Ultra",
      batteryKwh: 63.1,
      rangeKm: 500,
      imageUrl: "/cars/ev-hatch-coral.svg",
    },
    {
      brand: "MG",
      model: "MG4 Electric X",
      batteryKwh: 51.0,
      rangeKm: 425,
      imageUrl: "/cars/ev-hatch-teal.svg",
    },
    {
      brand: "Deepal",
      model: "S07",
      batteryKwh: 66.8,
      rangeKm: 485,
      imageUrl: "/cars/ev-suv-emerald.svg",
    },
    {
      brand: "NETA",
      model: "NETA V-II",
      batteryKwh: 36.1,
      rangeKm: 382,
      imageUrl: "/cars/ev-hatch-sky.svg",
    },
    {
      brand: "AION",
      model: "Y Plus 490 Premium",
      batteryKwh: 63.2,
      rangeKm: 490,
      imageUrl: "/cars/ev-suv-slate.svg",
    },
    {
      brand: "Volvo",
      model: "EX30 Single Motor Extended",
      batteryKwh: 69.0,
      rangeKm: 480,
      imageUrl: "/cars/ev-suv-emerald.svg",
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO car_models (id, brand, model, battery_kwh, range_km, image_url, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const car of defaults) {
    stmt.run(
      crypto.randomUUID(),
      car.brand,
      car.model,
      car.batteryKwh,
      car.rangeKm,
      car.imageUrl,
      now,
      now
    );
  }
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
    rangeKm: row.range_km !== null && row.range_km !== undefined ? Number(row.range_km) : null,
    imageUrl: row.image_url ? String(row.image_url) : null,
    isActive: Number(row.is_active) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listCarModels(includeInactive = false): CarModel[] {
  const db = getDb();
  const sql = includeInactive
    ? "SELECT * FROM car_models ORDER BY brand ASC, model ASC"
    : "SELECT * FROM car_models WHERE is_active = 1 ORDER BY brand ASC, model ASC";
  const rows = db.prepare(sql).all() as Record<string, unknown>[];
  return rows.map(mapCarModel);
}

export function getCarModelById(id: string): CarModel | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM car_models WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapCarModel(row) : null;
}

export function createCarModel(data: {
  brand: string;
  model: string;
  batteryKwh: number;
  rangeKm?: number | null;
  imageUrl?: string | null;
}): CarModel {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO car_models (id, brand, model, battery_kwh, range_km, image_url, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(
    id,
    data.brand.trim(),
    data.model.trim(),
    Number(data.batteryKwh),
    data.rangeKm ? Number(data.rangeKm) : null,
    data.imageUrl || null,
    now,
    now
  );
  return getCarModelById(id)!;
}

export function updateCarModel(
  id: string,
  data: {
    brand?: string;
    model?: string;
    batteryKwh?: number;
    rangeKm?: number | null;
    imageUrl?: string | null;
    isActive?: boolean;
  }
): CarModel | null {
  const db = getDb();
  const existing = getCarModelById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE car_models
     SET brand = ?, model = ?, battery_kwh = ?, range_km = ?, image_url = ?, is_active = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    data.brand !== undefined ? data.brand.trim() : existing.brand,
    data.model !== undefined ? data.model.trim() : existing.model,
    data.batteryKwh !== undefined ? Number(data.batteryKwh) : existing.batteryKwh,
    data.rangeKm !== undefined ? (data.rangeKm ? Number(data.rangeKm) : null) : existing.rangeKm,
    data.imageUrl !== undefined ? data.imageUrl : existing.imageUrl,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
    now,
    id
  );
  return getCarModelById(id);
}

export function deleteCarModel(id: string): { deleted: boolean; archived: boolean } {
  const db = getDb();
  const usage = db
    .prepare("SELECT COUNT(*) as cnt FROM user_vehicles WHERE car_model_id = ?")
    .get(id) as { cnt: number };

  if (usage && usage.cnt > 0) {
    // Soft archive so user history remains intact
    db.prepare(
      "UPDATE car_models SET is_active = 0, updated_at = ? WHERE id = ?"
    ).run(new Date().toISOString(), id);
    return { deleted: false, archived: true };
  }

  const res = db.prepare("DELETE FROM car_models WHERE id = ?").run(id);
  return { deleted: Number(res.changes) > 0, archived: false };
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
    activeVehicleId: row.active_vehicle_id ? String(row.active_vehicle_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function upsertUser(profile: {
  lineUserId: string;
  displayName: string;
  pictureUrl?: string | null;
  statusMessage?: string | null;
}): UserProfile {
  const db = getDb();
  const now = new Date().toISOString();
  const existing = db
    .prepare("SELECT * FROM users WHERE line_user_id = ?")
    .get(profile.lineUserId) as Record<string, unknown> | undefined;

  if (existing) {
    db.prepare(
      `UPDATE users
       SET display_name = ?, picture_url = COALESCE(?, picture_url), status_message = COALESCE(?, status_message), updated_at = ?
       WHERE line_user_id = ?`
    ).run(
      profile.displayName || String(existing.display_name),
      profile.pictureUrl ?? null,
      profile.statusMessage ?? null,
      now,
      profile.lineUserId
    );
  } else {
    db.prepare(
      `INSERT INTO users (line_user_id, display_name, picture_url, status_message, active_vehicle_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?)`
    ).run(
      profile.lineUserId,
      profile.displayName || "ผู้ใช้ EV",
      profile.pictureUrl ?? null,
      profile.statusMessage ?? null,
      now,
      now
    );
  }

  const updated = db
    .prepare("SELECT * FROM users WHERE line_user_id = ?")
    .get(profile.lineUserId) as Record<string, unknown>;
  return mapUser(updated);
}

export function getUserById(lineUserId: string): UserProfile | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE line_user_id = ?")
    .get(lineUserId) as Record<string, unknown> | undefined;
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
    rangeKm: row.range_km !== null && row.range_km !== undefined ? Number(row.range_km) : null,
    imageUrl: row.image_url ? String(row.image_url) : null,
    effectiveBatteryKwh: customBatteryKwh ?? batteryKwh,
  };
}

export function listUserVehicles(lineUserId: string): UserVehicle[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT uv.*, cm.brand, cm.model, cm.battery_kwh, cm.range_km, cm.image_url
       FROM user_vehicles uv
       JOIN car_models cm ON cm.id = uv.car_model_id
       WHERE uv.line_user_id = ?
       ORDER BY uv.created_at DESC`
    )
    .all(lineUserId) as Record<string, unknown>[];
  return rows.map(mapUserVehicle);
}

export function getUserVehicleById(vehicleId: string): UserVehicle | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT uv.*, cm.brand, cm.model, cm.battery_kwh, cm.range_km, cm.image_url
       FROM user_vehicles uv
       JOIN car_models cm ON cm.id = uv.car_model_id
       WHERE uv.id = ?`
    )
    .get(vehicleId) as Record<string, unknown> | undefined;
  return row ? mapUserVehicle(row) : null;
}

export function addOrSelectUserVehicle(params: {
  lineUserId: string;
  carModelId: string;
  nickname?: string | null;
  licensePlate?: string | null;
  customBatteryKwh?: number | null;
  setAsActive?: boolean;
}): UserVehicle {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO user_vehicles (id, line_user_id, car_model_id, nickname, license_plate, custom_battery_kwh, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.lineUserId,
    params.carModelId,
    params.nickname?.trim() || null,
    params.licensePlate?.trim() || null,
    params.customBatteryKwh ? Number(params.customBatteryKwh) : null,
    now
  );

  if (params.setAsActive !== false) {
    db.prepare(
      "UPDATE users SET active_vehicle_id = ?, updated_at = ? WHERE line_user_id = ?"
    ).run(id, now, params.lineUserId);
  }

  return getUserVehicleById(id)!;
}

export function setActiveUserVehicle(
  lineUserId: string,
  vehicleId: string
): boolean {
  const db = getDb();
  const owns = db
    .prepare("SELECT id FROM user_vehicles WHERE id = ? AND line_user_id = ?")
    .get(vehicleId, lineUserId);
  if (!owns) return false;

  db.prepare(
    "UPDATE users SET active_vehicle_id = ?, updated_at = ? WHERE line_user_id = ?"
  ).run(vehicleId, new Date().toISOString(), lineUserId);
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
      row.previous_odometer_km !== null && row.previous_odometer_km !== undefined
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

export function recalculateVehicleSessions(userVehicleId: string) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM charging_sessions
       WHERE user_vehicle_id = ?
       ORDER BY odometer_km ASC, created_at ASC`
    )
    .all(userVehicleId) as Record<string, unknown>[];

  const updateStmt = db.prepare(`
    UPDATE charging_sessions
    SET previous_odometer_km = ?, distance_since_prev_km = ?, actual_kwh = ?, cost_per_km = ?, km_per_kwh = ?
    WHERE id = ?
  `);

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

    updateStmt.run(
      prevOdo,
      dist,
      actualKwh,
      costPerKm,
      kmPerKwh,
      String(row.id)
    );
    prevOdo = odo;
  }
}

export function createChargingSession(params: {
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
}): ChargingSession {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO charging_sessions (
      id, line_user_id, user_vehicle_id, car_model_id, battery_kwh_snapshot,
      start_percent, target_percent, price_per_kwh, odometer_km,
      estimated_kwh, estimated_cost_thb, station_name, note, status,
      line_prompt_sent, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_actual', 0, ?)`
  ).run(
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
    now
  );

  recalculateVehicleSessions(params.userVehicleId);
  return getChargingSessionById(id)!;
}

export function markSessionLinePrompt(
  sessionId: string,
  sent: boolean,
  mode: "live" | "simulated" | "skipped"
) {
  const db = getDb();
  db.prepare(
    "UPDATE charging_sessions SET line_prompt_sent = ?, line_prompt_mode = ? WHERE id = ?"
  ).run(sent ? 1 : 0, mode, sessionId);
}

export function recordActualCost(params: {
  sessionId: string;
  actualCostThb: number;
  actualKwhOverride?: number | null;
  note?: string | null;
}): ChargingSession | null {
  const db = getDb();
  const existing = getChargingSessionById(params.sessionId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const metrics = calculateActualMetrics({
    actualCostThb: params.actualCostThb,
    pricePerKwh: existing.pricePerKwh,
    actualKwhOverride: params.actualKwhOverride,
    distanceSincePrevKm: existing.distanceSincePrevKm,
  });

  db.prepare(
    `UPDATE charging_sessions
     SET actual_cost_thb = ?, actual_kwh = ?, cost_per_km = ?, km_per_kwh = ?,
         note = COALESCE(?, note), status = 'completed', actual_recorded_at = ?
     WHERE id = ?`
  ).run(
    round2(params.actualCostThb),
    metrics.actualKwh,
    metrics.costPerKm,
    metrics.kmPerKwh,
    params.note !== undefined ? params.note?.trim() || null : null,
    now,
    params.sessionId
  );

  recalculateVehicleSessions(existing.userVehicleId);
  return getChargingSessionById(params.sessionId);
}

export function getChargingSessionById(id: string): ChargingSession | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT cs.*, cm.brand as car_brand, cm.model as car_model, cm.image_url as car_image_url,
              uv.nickname as vehicle_nickname, uv.license_plate as license_plate,
              u.display_name as user_display_name, u.picture_url as user_picture_url
       FROM charging_sessions cs
       JOIN car_models cm ON cm.id = cs.car_model_id
       JOIN user_vehicles uv ON uv.id = cs.user_vehicle_id
       JOIN users u ON u.line_user_id = cs.line_user_id
       WHERE cs.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapSession(row) : null;
}

export function getLatestPendingSessionForUser(
  lineUserId: string
): ChargingSession | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT cs.*, cm.brand as car_brand, cm.model as car_model, cm.image_url as car_image_url,
              uv.nickname as vehicle_nickname, uv.license_plate as license_plate,
              u.display_name as user_display_name, u.picture_url as user_picture_url
       FROM charging_sessions cs
       JOIN car_models cm ON cm.id = cs.car_model_id
       JOIN user_vehicles uv ON uv.id = cs.user_vehicle_id
       JOIN users u ON u.line_user_id = cs.line_user_id
       WHERE cs.line_user_id = ? AND cs.status = 'pending_actual'
       ORDER BY cs.created_at DESC
       LIMIT 1`
    )
    .get(lineUserId) as Record<string, unknown> | undefined;
  return row ? mapSession(row) : null;
}

export function listChargingSessions(filters: {
  lineUserId?: string;
  userVehicleId?: string;
  limit?: number;
}): ChargingSession[] {
  const db = getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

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

  const rows = db
    .prepare(
      `SELECT cs.*, cm.brand as car_brand, cm.model as car_model, cm.image_url as car_image_url,
              uv.nickname as vehicle_nickname, uv.license_plate as license_plate,
              u.display_name as user_display_name, u.picture_url as user_picture_url
       FROM charging_sessions cs
       JOIN car_models cm ON cm.id = cs.car_model_id
       JOIN user_vehicles uv ON uv.id = cs.user_vehicle_id
       JOIN users u ON u.line_user_id = cs.line_user_id
       ${whereClause}
       ORDER BY cs.created_at DESC
       ${limitClause}`
    )
    .all(...params) as Record<string, unknown>[];

  return rows.map(mapSession);
}

export function deleteChargingSession(
  sessionId: string,
  lineUserId?: string
): boolean {
  const db = getDb();
  const existing = getChargingSessionById(sessionId);
  if (!existing) return false;
  if (lineUserId && existing.lineUserId !== lineUserId) return false;

  const res = db
    .prepare("DELETE FROM charging_sessions WHERE id = ?")
    .run(sessionId);
  if (Number(res.changes) > 0) {
    recalculateVehicleSessions(existing.userVehicleId);
    return true;
  }
  return false;
}

export function getVehicleStats(
  lineUserId: string,
  userVehicleId?: string | null
): VehicleStats {
  const sessions = listChargingSessions({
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

export function logLineMessage(params: {
  lineUserId: string;
  sessionId?: string | null;
  direction: "outbound" | "inbound";
  mode: "live" | "simulated";
  messageType: string;
  payloadSummary: string;
  rawPayload?: unknown;
  status: "sent" | "simulated" | "received" | "failed";
  errorMessage?: string | null;
}): LineMessageLog {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const rawStr =
    params.rawPayload !== undefined
      ? typeof params.rawPayload === "string"
        ? params.rawPayload
        : JSON.stringify(params.rawPayload)
      : null;

  db.prepare(
    `INSERT INTO line_message_logs (
      id, line_user_id, session_id, direction, mode, message_type,
      payload_summary, raw_payload, status, error_message, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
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
    now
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

export function listLineMessageLogs(limit = 50): LineMessageLog[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT l.*, u.display_name as user_display_name
       FROM line_message_logs l
       LEFT JOIN users u ON u.line_user_id = l.line_user_id
       ORDER BY l.created_at DESC
       LIMIT ?`
    )
    .all(limit) as Record<string, unknown>[];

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

export function getAdminOverview() {
  const db = getDb();
  const userCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number }
  ).cnt;
  const carCount = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM car_models WHERE is_active = 1")
      .get() as { cnt: number }
  ).cnt;
  const sessionAgg = db
    .prepare(
      `SELECT
         COUNT(*) as total_sessions,
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_sessions,
         SUM(CASE WHEN status = 'pending_actual' THEN 1 ELSE 0 END) as pending_sessions,
         COALESCE(SUM(actual_cost_thb), 0) as total_actual_cost,
         COALESCE(SUM(actual_kwh), 0) as total_actual_kwh,
         COALESCE(SUM(CASE WHEN status = 'completed' AND distance_since_prev_km > 0 THEN distance_since_prev_km ELSE 0 END), 0) as total_distance,
         COALESCE(SUM(CASE WHEN status = 'completed' AND distance_since_prev_km > 0 THEN actual_cost_thb ELSE 0 END), 0) as leg_cost
       FROM charging_sessions`
    )
    .get() as Record<string, unknown>;

  const totalDistance = Number(sessionAgg.total_distance || 0);
  const legCost = Number(sessionAgg.leg_cost || 0);

  return {
    totalUsers: userCount,
    totalActiveCars: carCount,
    totalSessions: Number(sessionAgg.total_sessions || 0),
    completedSessions: Number(sessionAgg.completed_sessions || 0),
    pendingSessions: Number(sessionAgg.pending_sessions || 0),
    totalActualCostThb: round2(Number(sessionAgg.total_actual_cost || 0)),
    totalActualKwh: round2(Number(sessionAgg.total_actual_kwh || 0)),
    totalDistanceKm: round2(totalDistance),
    avgCostPerKm: totalDistance > 0 ? round2(legCost / totalDistance) : null,
  };
}

export function listAdminCustomers(): AdminCustomerSummary[] {
  const db = getDb();
  const users = db
    .prepare("SELECT * FROM users ORDER BY updated_at DESC")
    .all() as Record<string, unknown>[];

  return users.map((u) => {
    const lineUserId = String(u.line_user_id);
    const vehicles = listUserVehicles(lineUserId);
    const activeVehicle =
      vehicles.find((v) => v.id === String(u.active_vehicle_id || "")) ||
      vehicles[0] ||
      null;
    const stats = getVehicleStats(lineUserId);
    const latestSession = db
      .prepare(
        "SELECT created_at FROM charging_sessions WHERE line_user_id = ? ORDER BY created_at DESC LIMIT 1"
      )
      .get(lineUserId) as { created_at?: string } | undefined;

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
      lastSessionAt: latestSession?.created_at ?? null,
    };
  });
}
