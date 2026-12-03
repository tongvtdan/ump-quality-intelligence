// Adapted from createCharacteristic in src/App.jsx and src/lib/constants.js at e22fb30.
import { rotateNormalizedPoint } from "../balloons/coordinates";
import { isValidOccurrenceQuantity } from "../occurrences/completeness";
import { getDefaultUnit, type UnitSystem } from "../units/linear";

export const CHARACTERISTIC_SCHEMA_VERSION = 1;

export type Reading = number | string | null | undefined;
export type CharacteristicType = "dimension" | "gdt" | "note" | "visual";
export type Samples = Readonly<Partial<Record<number, number | string | null>>>;

export interface DimensionSpec {
  nominal?: Reading;
  tolerance?: Reading;
  unit?: string;
}

export interface InspectionSpec extends DimensionSpec {
  type?: CharacteristicType;
  dual?: DimensionSpec | null;
}

export interface InspectionOccurrence {
  id?: string;
  groupId?: string;
  quantity?: number;
  occurrenceIndex?: number;
  instancesExpanded?: boolean;
}

export interface InspectionCharacteristic extends InspectionSpec, InspectionOccurrence {
  samples?: Samples | null;
}

export interface InspectionDrawing {
  characteristics?: readonly InspectionCharacteristic[] | null;
}

export interface CharacteristicSeed extends InspectionCharacteristic {
  id: string;
  balloonNo: string | number;
  page?: number;
  isPlaced?: boolean;
  x?: number;
  y?: number;
  targetX?: number;
  targetY?: number;
  method?: string;
  notes?: string;
}

export interface Characteristic extends CharacteristicSeed {
  schemaVersion: typeof CHARACTERISTIC_SCHEMA_VERSION;
  balloonNo: string;
  groupId: string;
  quantity: number;
  instancesExpanded: boolean;
  page: number;
  isPlaced: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  type: CharacteristicType;
  unit: string;
  method: string;
  notes: string;
  samples: Samples;
}

const defaultMethod: Record<CharacteristicType, string> = { dimension: "DC", gdt: "CMM", note: "VS", visual: "VS" };

/** A caller supplies an ID so core creation is deterministic and independent of host storage. */
export function createCharacteristic(seed: CharacteristicSeed, unitSystem: UnitSystem = "metric"): Characteristic {
  const { id, quantity = 1, page = 1, type = "dimension", groupId = id } = seed;
  const balloonNo = String(seed.balloonNo).trim();
  if (!id.trim() || !groupId.trim() || !balloonNo ||
      (typeof seed.balloonNo === "number" && (!Number.isSafeInteger(seed.balloonNo) || seed.balloonNo < 1))) {
    throw new RangeError("A characteristic needs an ID, group ID, and balloon number.");
  }
  if (!Number.isSafeInteger(page) || page < 1 || !isValidOccurrenceQuantity(quantity)) throw new RangeError("Page or quantity is out of range.");

  const point = rotateNormalizedPoint({ x: seed.x ?? 0.5, y: seed.y ?? 0.5 }, 0);
  const target = rotateNormalizedPoint({ x: seed.targetX ?? point.x, y: seed.targetY ?? point.y }, 0);
  const qualitative = type === "note" || type === "visual";
  return {
    schemaVersion: CHARACTERISTIC_SCHEMA_VERSION, id, balloonNo, groupId, quantity, page, type,
    ...(seed.occurrenceIndex === undefined ? {} : { occurrenceIndex: seed.occurrenceIndex }),
    instancesExpanded: seed.instancesExpanded ?? false,
    isPlaced: seed.isPlaced ?? true,
    ...point, targetX: target.x, targetY: target.y,
    unit: qualitative ? "" : seed.unit ?? getDefaultUnit(unitSystem),
    nominal: seed.nominal ?? "", tolerance: seed.tolerance ?? "",
    dual: seed.dual ? { ...seed.dual } : null,
    method: seed.method ?? defaultMethod[type],
    notes: seed.notes ?? "", samples: { ...seed.samples },
  };
}
