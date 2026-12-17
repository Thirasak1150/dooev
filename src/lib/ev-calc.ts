export interface ChargeEstimateInput {
  batteryKwh: number;
  startPercent: number;
  targetPercent: number;
  pricePerKwh: number;
}

export interface ChargeEstimateResult {
  percentDelta: number;
  estimatedKwh: number;
  estimatedCostThb: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateChargeEstimate(
  input: ChargeEstimateInput
): ChargeEstimateResult {
  const percentDelta = Math.max(0, input.targetPercent - input.startPercent);
  const estimatedKwh = round2((input.batteryKwh * percentDelta) / 100);
  const estimatedCostThb = round2(estimatedKwh * input.pricePerKwh);
  return {
    percentDelta: round2(percentDelta),
    estimatedKwh,
    estimatedCostThb,
  };
}

export interface ActualChargeMetrics {
  actualKwh: number;
  costPerKm: number | null;
  kmPerKwh: number | null;
}

export function calculateActualMetrics(params: {
  actualCostThb: number;
  pricePerKwh: number;
  actualKwhOverride?: number | null;
  distanceSincePrevKm?: number | null;
}): ActualChargeMetrics {
  const actualKwh =
    params.actualKwhOverride && params.actualKwhOverride > 0
      ? round2(params.actualKwhOverride)
      : params.pricePerKwh > 0
        ? round2(params.actualCostThb / params.pricePerKwh)
        : 0;

  let costPerKm: number | null = null;
  let kmPerKwh: number | null = null;

  if (params.distanceSincePrevKm && params.distanceSincePrevKm > 0) {
    costPerKm = round2(params.actualCostThb / params.distanceSincePrevKm);
    if (actualKwh > 0) {
      kmPerKwh = round2(params.distanceSincePrevKm / actualKwh);
    }
  }

  return {
    actualKwh,
    costPerKm,
    kmPerKwh,
  };
}

export const THAI_STATION_PRICE_PRESETS = [
  { label: "บ้าน TOU Off-Peak", price: 2.64, tag: "AC บ้าน" },
  { label: "บ้านปกติ", price: 4.5, tag: "AC บ้าน" },
  { label: "PEA Volta / PTT Off-Peak", price: 6.5, tag: "DC" },
  { label: "PTT EV Station PluZ", price: 7.5, tag: "DC" },
  { label: "EA Anywhere / Elex", price: 7.9, tag: "DC" },
  { label: "Supercharger / Fast", price: 8.9, tag: "DC Fast" },
] as const;

export function formatThb(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: 0,
  }).format(value);
}
