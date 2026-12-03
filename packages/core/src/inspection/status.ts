// Adapted from src/lib/exporters.js at e22fb30.
import type { InspectionCharacteristic, InspectionDrawing } from "../model/characteristic";
import { missingOccurrences } from "../occurrences/completeness";
import { hasConsistentDualSpec } from "./dual";
import { getDualLimits, inspectionUnit, parseSampleMeasurement } from "./limits";

export const inspectionStatuses = ["OPEN", "OK", "NG"] as const;
export type InspectionStatus = (typeof inspectionStatuses)[number];
export type OverallInspectionStatus = "OPEN" | "PASS" | "FAIL";

export function isBlankSample(sample: string | number | null | undefined): boolean {
  return sample == null || (typeof sample === "string" && !sample.trim());
}

export function getStatus(
  characteristic: InspectionCharacteristic | null | undefined,
  sampleCount: number,
): InspectionStatus {
  if (!characteristic || !Number.isSafeInteger(sampleCount) || sampleCount <= 0) return "OPEN";
  const qualitative = characteristic.type === "note" || characteristic.type === "visual";
  const limits = getDualLimits(characteristic);
  const { lsl, usl } = limits.primary;
  const unit = limits.primary.unit ?? inspectionUnit(characteristic);
  if (!qualitative && ((lsl === "" && usl === "") || !hasConsistentDualSpec(characteristic, limits))) {
    return "OPEN";
  }

  let completed = 0;
  for (const [key, sample] of Object.entries(characteristic.samples ?? {})) {
    const index = Number(key);
    if (!Number.isSafeInteger(index) || index < 0 || index >= sampleCount || String(index) !== key) continue;
    if (isBlankSample(sample)) continue;

    if (qualitative) {
      if (String(sample).trim().toUpperCase() !== "OK") return "NG";
    } else {
      const reading = parseSampleMeasurement(sample, unit);
      if (reading === null || (lsl !== "" && reading < lsl) || (usl !== "" && reading > usl)) return "NG";
    }
    completed += 1;
  }
  const unexpanded = (characteristic.quantity ?? 1) > 1 && !characteristic.instancesExpanded;
  return completed === sampleCount && !unexpanded ? "OK" : "OPEN";
}

export function overallStatus(
  characteristics: readonly InspectionCharacteristic[],
  sampleCount: number,
): OverallInspectionStatus {
  const statuses = characteristics.map((characteristic) => getStatus(characteristic, sampleCount));
  if (statuses.includes("NG")) return "FAIL";
  if (!statuses.length || statuses.includes("OPEN") || missingOccurrences(characteristics)) return "OPEN";
  return "PASS";
}

export function overallProjectStatus(
  drawings: readonly InspectionDrawing[] | null | undefined,
  sampleCount: number,
): OverallInspectionStatus {
  const statuses = drawings?.map((drawing) => overallStatus(drawing.characteristics ?? [], sampleCount));
  if (statuses?.includes("FAIL")) return "FAIL";
  if (!statuses?.length || statuses.includes("OPEN")) return "OPEN";
  return "PASS";
}
