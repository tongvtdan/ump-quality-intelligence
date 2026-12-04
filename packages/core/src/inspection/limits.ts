// Adapted from src/lib/exporters.js at e22fb30.
import { ARCSECONDS_PER_DEGREE, parseAngleToArcseconds } from "../units/angles";
import { addDecimals, decimalToNumber, readDecimalToken, scaleDecimal, zeroDecimal, type Decimal } from "../units/decimal";
import type { DimensionSpec, InspectionSpec, Reading } from "../model/characteristic";

export interface InspectionLimits {
  usl: number | "";
  lsl: number | "";
}

export interface DualInspectionLimits {
  primary: InspectionLimits & { unit?: string };
  dual: (InspectionLimits & { unit: string }) | null;
}

export const decimal = String.raw`(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?`;
const linearReading = new RegExp(String.raw`^(?:[Ø∅R]\s*)?([+-]?)\s*(${decimal})\s*(MM|IN|")?$`, "i");
const degreeReading = new RegExp(String.raw`^([+-]?)\s*(${decimal})(?:\s*(?:°|deg))?$`, "i");
const offset = String.raw`[+-]?\s*${decimal}`;
const separatedOffsets = new RegExp(String.raw`^(${offset})(?:\s*,\s*|\s+)(${offset})$`, "i");
const symmetricPrefix = /^(?:±|\+\s*[/\\-]?\s*-)/;
const angularNotation = /[°'′’″]|\d\s*(?:deg|min|sec)\b/i;
const geometryPrefix = /^[Ø∅R]/i;

function textOf(value: Reading): string {
  return String(value ?? "").trim();
}

export function inspectionUnit(spec: DimensionSpec): string | undefined {
  if (spec.unit?.trim()) return spec.unit.trim().toUpperCase();

  const firstOffset = textOf(spec.tolerance).split("/", 1)[0];
  for (const value of [spec.nominal, spec.tolerance, firstOffset]) {
    const text = textOf(value).replace(/(?:^|\s+)(?:MAX|MIN)$/i, "");
    if (angularNotation.test(text)) return "°";
    const suffix = /\d[.,]?\s*(MM|IN|")$/i.exec(text)?.[1];
    if (suffix) return suffix === '"' ? "IN" : suffix.toUpperCase();
  }
  return undefined;
}

export function inspectionDualUnits(spec: InspectionSpec): [string, string] {
  const primary = inspectionUnit(spec);
  const secondary = spec.dual && inspectionUnit(spec.dual);
  return [primary ?? (secondary === "MM" ? "IN" : "MM"), secondary ?? (primary === "IN" ? "MM" : "IN")];
}

function isAngleUnit(unit: string | undefined): boolean {
  return unit === "°" || unit === "DEG";
}

function readDecimal(match: RegExpExecArray): Decimal | null {
  return readDecimalToken(match[1] + match[2].replace(",", "."));
}

// Work in arcseconds for angular dimensions so limits and readings share one conversion.
function readMeasurement(text: string, unit: string | undefined): Decimal | null {
  if (isAngleUnit(unit)) {
    const plain = degreeReading.exec(text);
    if (!plain) return parseAngleToArcseconds(text);
    const degrees = readDecimal(plain);
    return degrees && scaleDecimal(degrees, ARCSECONDS_PER_DEGREE);
  }

  const match = linearReading.exec(text);
  if (!match) return null;
  const suffix = match[3] === '"' ? "IN" : match[3]?.toUpperCase();
  if (unit && suffix && unit !== suffix) return null;
  return readDecimal(match);
}

export function parseMeasurement(value: Reading, unit?: string): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const reading = readMeasurement(textOf(value), unit);
  if (reading === null) return null;
  const number = decimalToNumber(reading, isAngleUnit(unit) ? ARCSECONDS_PER_DEGREE : 1n);
  return Number.isFinite(number) ? number : null;
}

export function parseSampleMeasurement(value: Reading, unit?: string): number | null {
  if (!unit && inspectionUnit({ nominal: value })) return null;
  return parseMeasurement(value, unit);
}

export function parseNumber(value: Reading, unit?: string): number | null {
  if (typeof value === "number") return parseMeasurement(value);
  const text = textOf(value).replace(/(?:^|\s+)(?:MAX|MIN)$/i, "").replace(symmetricPrefix, "").trim();
  const context = unit?.trim().toUpperCase() || (angularNotation.test(text) ? "°" : undefined);
  return parseMeasurement(text, context);
}

function blankLimits(): InspectionLimits {
  return { usl: "", lsl: "" };
}

function singleLimit(text: string): { value: string; kind: "MAX" | "MIN" } | null {
  const match = /^(?:(.*?)\s+)?(MAX|MIN)$/i.exec(text);
  if (!match) return null;
  return { value: match[1]?.trim() ?? "", kind: match[2].toUpperCase() === "MAX" ? "MAX" : "MIN" };
}

export function nominalMeasurementText(value: Reading): string {
  const text = textOf(value);
  return singleLimit(text)?.value ?? text;
}

export function parseNominal(value: Reading, unit?: string): number | null {
  return parseMeasurement(nominalMeasurementText(value), unit);
}

type OffsetSign = "+" | "-" | "";

interface SignedOffset {
  value: Decimal;
  sign: OffsetSign;
  text: string;
}

type ParsedTolerance =
  | { kind: "limit"; bound: "MAX" | "MIN"; value?: Decimal; text?: string }
  | { kind: "symmetric"; magnitude: Decimal; text: string }
  | { kind: "offsets"; first: SignedOffset; second?: SignedOffset };

function readSignedOffset(text: string, unit: string | undefined): SignedOffset | null {
  if (geometryPrefix.test(text)) return null;
  const value = readMeasurement(text, unit);
  if (value === null) return null;
  const start = text[0];
  return { value, sign: start === "+" || start === "-" ? start : "", text };
}

export function readTolerance(text: string, unit: string | undefined): ParsedTolerance | null {
  const limit = singleLimit(text);
  if (limit) {
    if (!limit.value) return { kind: "limit", bound: limit.kind };
    const measurement = readSignedOffset(limit.value, unit);
    return measurement && { kind: "limit", bound: limit.kind, value: measurement.value, text: measurement.text };
  }

  if (symmetricPrefix.test(text)) {
    const measurement = readSignedOffset(text.replace(symmetricPrefix, "").trim(), unit);
    if (measurement === null || measurement.value.coefficient < 0n) return null;
    return { kind: "symmetric", magnitude: measurement.value, text: measurement.text };
  }

  const single = readSignedOffset(text, unit);
  if (single) {
    return single.sign
      ? { kind: "offsets", first: single }
      : { kind: "symmetric", magnitude: single.value, text: single.text };
  }

  const parts = text.includes("/") ? text.split("/") : separatedOffsets.exec(text)?.slice(1);
  if (parts?.length !== 2) return null;
  const [first, second] = parts.map((part) => readSignedOffset(part.trim(), unit));
  if (first === null || second === null) return null;
  if ((!first.sign && first.value.coefficient !== 0n) || (!second.sign && second.value.coefficient !== 0n)) return null;
  return { kind: "offsets", first, second };
}

export function getLimits(spec: InspectionSpec | null | undefined): InspectionLimits {
  if (!spec || spec.type === "note" || spec.type === "visual") return blankLimits();
  const unit = inspectionUnit(spec);
  const nominal = textOf(spec.nominal);
  const tolerance = textOf(spec.tolerance);
  const parsed = readTolerance(tolerance, unit);
  const scale = isAngleUnit(unit) ? ARCSECONDS_PER_DEGREE : 1n;

  const nominalLimit = singleLimit(nominal);
  if (parsed?.kind === "limit" || nominalLimit) {
    const toleranceLimit = parsed?.kind === "limit" ? parsed : null;
    if (nominalLimit && tolerance && (toleranceLimit?.bound !== nominalLimit.kind || toleranceLimit.value)) {
      return blankLimits();
    }
    const value = toleranceLimit?.value
      ? decimalToNumber(toleranceLimit.value, scale)
      : parseNominal(nominal, unit);
    if (value === null || !Number.isFinite(value)) return blankLimits();
    return (toleranceLimit?.bound ?? nominalLimit?.kind) === "MAX" ? { usl: value, lsl: "" } : { usl: "", lsl: value };
  }

  const nominalValue = readMeasurement(nominal, unit);
  if (nominalValue === null || !parsed) return blankLimits();
  const offsets = parsed.kind === "symmetric"
    ? [scaleDecimal(parsed.magnitude, -1n), parsed.magnitude]
    : [parsed.first.value, parsed.second?.value ?? zeroDecimal];
  const [a, b] = offsets.map((offset) => decimalToNumber(addDecimals(nominalValue, offset), scale));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return blankLimits();
  return { lsl: Math.min(a, b), usl: Math.max(a, b) };
}

export function hasSpecifiedLimits(spec: DimensionSpec): boolean {
  return Boolean(textOf(spec.tolerance) || singleLimit(textOf(spec.nominal)));
}

function printedHalfStep(reading: Reading, fallback: number): number {
  if (typeof reading !== "string") return fallback;
  const token = linearReading.exec(reading.trim())?.[2];
  if (!token) return fallback;
  const [mantissa, exponent] = token.split(/e/i);
  const fraction = /[.,](\d*)$/.exec(mantissa)?.[1];
  if (!fraction?.length && exponent === undefined) return fallback;
  const halfStep = 0.5 * 10 ** (Number(exponent ?? 0) - (fraction?.length ?? 0));
  return Number.isFinite(halfStep) ? halfStep : fallback;
}

export function nominalHalfStep(spec: DimensionSpec, fallback: number): number {
  const nominal = singleLimit(textOf(spec.nominal))?.value ?? spec.nominal;
  return printedHalfStep(nominal, fallback);
}

// Keep nominal rounding separate because it shifts both bounds together.
export function linearLimitRounding(spec: DimensionSpec, unit: string, fallback: number): {
  lsl: number;
  usl: number;
  usesNominal: boolean;
} {
  const parsed = readTolerance(textOf(spec.tolerance), unit);
  if (parsed?.kind === "limit" && parsed.text !== undefined) {
    const rounding = printedHalfStep(parsed.text, fallback);
    return { lsl: rounding, usl: rounding, usesNominal: false };
  }
  if (!parsed || parsed.kind === "limit") return { lsl: 0, usl: 0, usesNominal: true };

  const numericTolerance = typeof spec.tolerance === "number" ? spec.tolerance : undefined;
  if (parsed.kind === "symmetric") {
    const rounding = printedHalfStep(numericTolerance ?? parsed.text, fallback);
    return { lsl: rounding, usl: rounding, usesNominal: true };
  }

  const first = printedHalfStep(numericTolerance ?? parsed.first.text, fallback);
  const second = parsed.second ? printedHalfStep(parsed.second.text, fallback) : 0;
  const delta = addDecimals(parsed.first.value, scaleDecimal(parsed.second?.value ?? zeroDecimal, -1n)).coefficient;
  if (delta < 0n) return { lsl: first, usl: second, usesNominal: true };
  if (delta > 0n) return { lsl: second, usl: first, usesNominal: true };
  const rounding = Math.min(first, second);
  return { lsl: rounding, usl: rounding, usesNominal: true };
}

export function getDualLimits(spec: InspectionSpec | null | undefined): DualInspectionLimits {
  if (!spec?.dual || !textOf(spec.dual.nominal)) return { primary: getLimits(spec), dual: null };
  const [primaryUnit, dualUnit] = inspectionDualUnits(spec);
  return {
    primary: { ...getLimits({ ...spec, unit: primaryUnit }), unit: primaryUnit },
    dual: { ...getLimits({ ...spec.dual, type: spec.type, unit: dualUnit }), unit: dualUnit },
  };
}
