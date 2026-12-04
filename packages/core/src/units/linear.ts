// Adapted from MM_PER_INCH, convertLinearValue, convertToleranceString, and
// isDualDimensionConsistent in src/lib/utils.js, and getDefaultUnit and
// normalizeUnitSystem in src/lib/constants.js, at e22fb30.
//
// Conservative deviations from the source, so unknown never reads as known:
// - An unsupported unit pair returns null instead of the unconverted value.
// - Numeric text must be a complete number. "12abc" is rejected, not read as 12.
// - Tolerance text that cannot be converted returns null, never the original
//   text, because the caller would otherwise apply it in the wrong unit.
// - A secondary nominal that is present but unreadable is inconsistent.

import { readTolerance } from "../inspection/limits";
import { decimalToNumber, type Decimal } from "./decimal";
import { readStrictNumber as readNumber } from "./number";

export const MM_PER_INCH = 25.4;
export const linearConversionPlaces = { MM: 3, IN: 4 } as const;

export type LinearUnit = "MM" | "IN";
export type UnitSystem = "metric" | "inch";


function readUnit(unit: unknown): string {
  return String(unit ?? "").trim().toUpperCase();
}

export function normalizeUnitSystem(value: unknown): UnitSystem {
  return value === "inch" ? "inch" : "metric";
}

export function getDefaultUnit(unitSystem: unknown): LinearUnit {
  return normalizeUnitSystem(unitSystem) === "inch" ? "IN" : "MM";
}

export function convertLinearValue(
  value: number | string | null | undefined,
  fromUnit: string,
  toUnit: string,
  decimals: number | null = null,
): number | null {
  const num = readNumber(value);
  if (num === null) return null;

  if (decimals !== null && !(Number.isInteger(decimals) && decimals >= 0 && decimals <= 100)) return null;

  const from = readUnit(fromUnit);
  const to = readUnit(toUnit);
  if (from === to && (from === "MM" || from === "IN")) return num;

  if (from === "MM" && to === "IN") return Number((num / MM_PER_INCH).toFixed(decimals ?? linearConversionPlaces.IN));
  if (from === "IN" && to === "MM") return Number((num * MM_PER_INCH).toFixed(decimals ?? linearConversionPlaces.MM));
  return null;
}

// Match inspection's tolerance grammar. Keep empty text and bare limit markers
// because they carry no unit. Round to the nearest display precision.
export function convertToleranceString(toleranceText: string, fromUnit: string, toUnit: string): string | null {
  const tolerance = String(toleranceText ?? "").trim();
  const upper = tolerance.toUpperCase();
  if (!tolerance || upper === "MAX" || upper === "MIN") return upper;

  const from = readUnit(fromUnit);
  const to = readUnit(toUnit);
  if ((from !== "MM" && from !== "IN") || (to !== "MM" && to !== "IN")) return null;
  const parsed = readTolerance(tolerance, from);
  if (!parsed) return null;
  if (from === to) return tolerance;

  function convert(value: Decimal): number | null {
    const converted = convertLinearValue(decimalToNumber(value), from, to);
    return converted !== null && Number.isFinite(converted) ? converted : null;
  }

  if (parsed.kind === "limit") {
    if (parsed.value === undefined) return parsed.bound;
    const converted = convert(parsed.value);
    return converted === null ? null : `${converted} ${parsed.bound}`;
  }

  if (parsed.kind === "symmetric") {
    const converted = convert(parsed.magnitude);
    return converted === null ? null : `±${converted}`;
  }

  const first = convert(parsed.first.value);
  if (first === null) return null;
  const firstText = `${parsed.first.sign}${Math.abs(first)}`;
  if (!parsed.second) return firstText;
  const second = convert(parsed.second.value);
  return second === null ? null : `${firstText}/${parsed.second.sign}${Math.abs(second)}`;
}

export interface DualDimensionPart {
  nominal?: number | string | null;
  unit?: string | null;
}

export interface DualDimensionCheck {
  consistent: boolean;
  expectedSecondaryNominal?: number;
  difference?: number;
  reason?: "unreadable-nominal" | "unsupported-units";
}

// No secondary dimension means there is nothing to compare. A secondary that is
// present but cannot be compared is reported inconsistent so the caller holds
// the row at OPEN.
export function isDualDimensionConsistent(
  primary: DualDimensionPart | null | undefined,
  secondary: DualDimensionPart | null | undefined,
  epsilon = 0.02,
): DualDimensionCheck {
  if (!primary || !secondary) return { consistent: true };

  const primaryNominal = readNumber(primary.nominal);
  const secondaryNominal = readNumber(secondary.nominal);
  if (primaryNominal === null || secondaryNominal === null) {
    return { consistent: false, reason: "unreadable-nominal" };
  }

  const primaryUnit = readUnit(primary.unit) || "MM";
  const secondaryUnit = readUnit(secondary.unit) || (primaryUnit === "MM" ? "IN" : "MM");

  const expected = convertLinearValue(primaryNominal, primaryUnit, secondaryUnit);
  if (expected === null) return { consistent: false, reason: "unsupported-units" };

  const difference = Math.abs(expected - secondaryNominal);
  return {
    consistent: difference <= epsilon,
    expectedSecondaryNominal: expected,
    difference: Number(difference.toFixed(4)),
  };
}
