// Adapted from src/lib/exporters.js at e22fb30.
import { missingOccurrences, type InspectionOccurrence } from "../occurrences/completeness";
import { getLimits, inspectionUnit, parseMeasurement, type InspectionSpec } from "./limits";

export const inspectionStatuses = ["OPEN", "OK", "NG"] as const;
export type InspectionStatus = (typeof inspectionStatuses)[number];
export type OverallInspectionStatus = "OPEN" | "PASS" | "FAIL";

export interface InspectionCharacteristic extends InspectionSpec, InspectionOccurrence {
  samples?: Readonly<Partial<Record<number, number | string | null>>> | null;
}

export interface InspectionDrawing {
  characteristics?: readonly InspectionCharacteristic[] | null;
}

export function getStatus(
  characteristic: InspectionCharacteristic | null | undefined,
  sampleCount: number,
): InspectionStatus {
  if (!characteristic || !Number.isSafeInteger(sampleCount) || sampleCount <= 0) return "OPEN";
  const qualitative = characteristic.type === "note" || characteristic.type === "visual";
  const { lsl, usl } = getLimits(characteristic);
  if (!qualitative && lsl === "" && usl === "") return "OPEN";
  const unit = inspectionUnit(characteristic);

  let completed = 0;
  for (const [key, sample] of Object.entries(characteristic.samples ?? {})) {
    const index = Number(key);
    if (!Number.isSafeInteger(index) || index < 0 || index >= sampleCount || String(index) !== key) continue;
    if (sample == null || (typeof sample === "string" && !sample.trim())) continue;

    if (qualitative) {
      if (String(sample).trim().toUpperCase() !== "OK") return "NG";
    } else {
      const reading = parseMeasurement(sample, unit);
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
