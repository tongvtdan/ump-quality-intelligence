// Adapted from computePastedSampleUpdates and computeAutoFillSampleUpdates in src/lib/utils.js at e22fb30.
import { getDualLimits, inspectionUnit, nominalMeasurementText, parseSampleMeasurement } from "../inspection/limits";
import { isBlankSample } from "../inspection/status";
import type { InspectionCharacteristic } from "../model/characteristic";

type SamplePatch = Partial<Record<number, string>>;
export type SampleUpdates = Partial<Record<string, SamplePatch>>;
export type SampleFillMode = "nominal" | "visuals-ok";
const MAX_AUTOFILL_CELLS = 100_000;

export interface InvalidPastedSampleCell {
  characteristicId: string;
  sampleIndex: number;
  value: string;
}

export interface PastedSampleResult {
  updates: SampleUpdates;
  invalidCells: InvalidPastedSampleCell[];
}

function rowIndices(rows: readonly InspectionCharacteristic[]): Map<string, number> {
  const indices = new Map<string, number>();
  rows.forEach(({ id }, index) => {
    if (id?.trim()) indices.set(id, indices.has(id) ? -1 : index);
  });
  return indices;
}

function isQualitative(row: InspectionCharacteristic): boolean {
  return row.type === "visual" || row.type === "note";
}

function samplingUnit(row: InspectionCharacteristic): string | undefined {
  return getDualLimits(row).primary.unit ?? inspectionUnit(row);
}

function validSampleCount(count: number): boolean {
  return Number.isSafeInteger(count) && count > 0;
}

export function computePastedSampleUpdates(
  rows: readonly InspectionCharacteristic[],
  startCharacteristicId: string,
  startSampleIndex: number,
  sampleCount: number,
  grid: readonly (readonly string[])[],
): PastedSampleResult {
  const updates = Object.create(null) as SampleUpdates;
  const invalidCells: InvalidPastedSampleCell[] = [];
  const result = { updates, invalidCells };
  if (!validSampleCount(sampleCount) || !Number.isSafeInteger(startSampleIndex) || startSampleIndex < 0 || startSampleIndex >= sampleCount) {
    return result;
  }
  const indices = rowIndices(rows);
  const startRow = indices.get(startCharacteristicId) ?? -1;
  if (startRow < 0) return result;

  for (let r = 0; r < grid.length && startRow + r < rows.length; r += 1) {
    const row = rows[startRow + r];
    const id = row.id;
    if (id === undefined || indices.get(id) !== startRow + r) continue;
    const qualitative = isQualitative(row);
    const unit = qualitative ? undefined : samplingUnit(row);

    for (let c = 0; c < grid[r].length && startSampleIndex + c < sampleCount; c += 1) {
      const value = grid[r][c]?.trim();
      if (!value) continue;
      const reading = qualitative ? value.toUpperCase() : value;
      const sampleIndex = startSampleIndex + c;
      const valid = qualitative ? reading === "OK" || reading === "NG" : parseSampleMeasurement(reading, unit) !== null;
      if (!valid) {
        invalidCells.push({ characteristicId: id, sampleIndex, value });
        continue;
      }
      (updates[id] ??= {})[sampleIndex] = reading;
    }
  }
  return result;
}

export function computeAutoFillSampleUpdates(
  rows: readonly InspectionCharacteristic[],
  sampleCount: number,
  targetId: string | null = null,
  mode: SampleFillMode = "nominal",
  overwrite = false,
): SampleUpdates {
  const updates = Object.create(null) as SampleUpdates;
  if (!validSampleCount(sampleCount)) return updates;
  const indices = rowIndices(rows);
  let remainingCells = MAX_AUTOFILL_CELLS;

  for (const [id, index] of indices) {
    if (index < 0 || (targetId !== null && id !== targetId)) continue;
    const row = rows[index];
    const qualitative = isQualitative(row);
    if (!qualitative && mode === "visuals-ok") continue;
    const value = qualitative ? "OK" : nominalMeasurementText(row.nominal);
    if (!qualitative && parseSampleMeasurement(value, samplingUnit(row)) === null) continue;
    if (sampleCount > remainingCells) throw new RangeError(`Autofill can check at most ${MAX_AUTOFILL_CELLS} cells per call.`);
    remainingCells -= sampleCount;

    for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
      if (overwrite === true || isBlankSample(row.samples?.[sampleIndex])) (updates[id] ??= {})[sampleIndex] = value;
    }
  }
  return updates;
}
