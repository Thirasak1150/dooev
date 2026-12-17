export interface CarModel {
  id: string;
  brand: string;
  model: string;
  batteryKwh: number;
  rangeKm: number | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  lineUserId: string;
  displayName: string;
  pictureUrl: string | null;
  statusMessage: string | null;
  activeVehicleId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserVehicle {
  id: string;
  lineUserId: string;
  carModelId: string;
  nickname: string | null;
  licensePlate: string | null;
  customBatteryKwh: number | null;
  createdAt: string;
  // Joined from car_models
  brand: string;
  model: string;
  batteryKwh: number;
  rangeKm: number | null;
  imageUrl: string | null;
  effectiveBatteryKwh: number;
}

export type ChargingSessionStatus = "pending_actual" | "completed";

export interface ChargingSession {
  id: string;
  lineUserId: string;
  userVehicleId: string;
  carModelId: string;
  batteryKwhSnapshot: number;
  startPercent: number;
  targetPercent: number;
  pricePerKwh: number;
  odometerKm: number;
  previousOdometerKm: number | null;
  distanceSincePrevKm: number | null;
  estimatedKwh: number;
  estimatedCostThb: number;
  actualCostThb: number | null;
  actualKwh: number | null;
  costPerKm: number | null;
  kmPerKwh: number | null;
  stationName: string | null;
  note: string | null;
  status: ChargingSessionStatus;
  linePromptSent: boolean;
  linePromptMode: "live" | "simulated" | "skipped" | null;
  createdAt: string;
  actualRecordedAt: string | null;
  // Joined info
  carBrand?: string;
  carModel?: string;
  carImageUrl?: string | null;
  vehicleNickname?: string | null;
  licensePlate?: string | null;
  userDisplayName?: string;
  userPictureUrl?: string | null;
}

export interface VehicleStats {
  totalSessions: number;
  completedSessions: number;
  pendingSessions: number;
  totalEstimatedCostThb: number;
  totalActualCostThb: number;
  totalActualKwh: number;
  totalDistanceKm: number;
  avgCostPerKm: number | null;
  avgKmPerKwh: number | null;
  latestOdometerKm: number | null;
}

export interface LineMessageLog {
  id: string;
  lineUserId: string;
  sessionId: string | null;
  direction: "outbound" | "inbound";
  mode: "live" | "simulated";
  messageType: string;
  payloadSummary: string;
  rawPayload: string | null;
  status: "sent" | "simulated" | "received" | "failed";
  errorMessage: string | null;
  createdAt: string;
  userDisplayName?: string;
}

export interface AdminCustomerSummary {
  lineUserId: string;
  displayName: string;
  pictureUrl: string | null;
  createdAt: string;
  updatedAt: string;
  activeCarLabel: string | null;
  activeCarImageUrl: string | null;
  vehicleCount: number;
  sessionCount: number;
  completedSessionCount: number;
  totalActualCostThb: number;
  totalActualKwh: number;
  totalDistanceKm: number;
  avgCostPerKm: number | null;
  lastSessionAt: string | null;
}
