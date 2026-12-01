// Adapted from src/lib/exporters.js at e22fb30.
import { ARCSECONDS_PER_DEGREE, parseAngleToArcseconds } from "../units/angles";
import { addDecimals, decimalToNumber, readDecimalToken, scaleDecimal, zeroDecimal, type Decimal } from "../units/decimal";

type Reading = number | string | null | undefined;

interface DimensionSpec {
  nominal?: Reading;
  tolerance?: Reading;
  unit?: string;
}

export interface InspectionSpec extends DimensionSpec {
  type?: "dimension" | "gdt" | "note" | "visual";
  dual?: DimensionSpec | null;
}

export interface InspectionLimits {
  usl: number | "";
  lsl: number | "";
}

export interface DualInspectionLimits {
  primary: InspectionLimits & { unit?: string };
  dual: (InspectionLimits & { unit: string }) | null;
}

const decimal = String.raw`(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?`;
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

  for (const value of [spec.nominal, spec.tolerance]) {
    const text = textOf(value).replace(/(?:^|\s+)(?:MAX|MIN)$/i, "");
    if (angularNotation.test(text)) return "°";
    const suffix = /\d\s*(MM|IN|")$/i.exec(text)?.[1];
    if (suffix) return suffix === '"' ? "IN" : suffix.toUpperCase();
  }
  return undefined;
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

function readOffsets(
  text: string,
  read: (value: string) => Decimal | null,
): [Decimal, Decimal] | null {
  if (symmetricPrefix.test(text)) {
    const magnitude = read(text.replace(symmetricPrefix, "").trim());
    return magnitude === null || magnitude.coefficient < 0n ? null : [scaleDecimal(magnitude, -1n), magnitude];
  }

  const offsetValue = read(text);
  if (offsetValue !== null) {
    if (text.startsWith("+")) return [zeroDecimal, offsetValue];
    if (text.startsWith("-")) return [offsetValue, zeroDecimal];
    return [scaleDecimal(offsetValue, -1n), offsetValue];
  }

  const parts = text.includes("/") ? text.split("/") : separatedOffsets.exec(text)?.slice(1);
  if (parts?.length !== 2) return null;
  const [first, second] = parts.map((part) => part.trim());
  const a = read(first);
  const b = read(second);
  if (a === null || b === null) return null;
  if ((a.coefficient !== 0n && !/^[+-]/.test(first)) || (b.coefficient !== 0n && !/^[+-]/.test(second))) return null;
  return [a, b];
}

export function getLimits(spec: InspectionSpec | null | undefined): InspectionLimits {
  if (!spec || spec.type === "note" || spec.type === "visual") return blankLimits();
  const unit = inspectionUnit(spec);
  const nominal = textOf(spec.nominal);
  const tolerance = textOf(spec.tolerance);

  const nominalLimit = singleLimit(nominal);
  const toleranceLimit = singleLimit(tolerance);
  const limit = toleranceLimit ?? nominalLimit;
  if (limit) {
    if (toleranceLimit && geometryPrefix.test(toleranceLimit.value)) return blankLimits();
    if (nominalLimit && tolerance && (toleranceLimit?.kind !== nominalLimit.kind || toleranceLimit.value)) {
      return blankLimits();
    }
    const value = parseMeasurement(limit.value || nominalLimit?.value || nominal, unit);
    if (value === null) return blankLimits();
    return limit.kind === "MAX" ? { usl: value, lsl: "" } : { usl: "", lsl: value };
  }

  const nominalValue = readMeasurement(nominal, unit);
  const offsets = readOffsets(tolerance, (text) => geometryPrefix.test(text) ? null : readMeasurement(text, unit));
  if (nominalValue === null || !offsets) return blankLimits();
  const scale = isAngleUnit(unit) ? ARCSECONDS_PER_DEGREE : 1n;
  const [a, b] = offsets.map((offset) => decimalToNumber(addDecimals(nominalValue, offset), scale));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return blankLimits();
  return { lsl: Math.min(a, b), usl: Math.max(a, b) };
}

export function getDualLimits(spec: InspectionSpec | null | undefined): DualInspectionLimits {
  if (!spec?.dual || !textOf(spec.dual.nominal)) return { primary: getLimits(spec), dual: null };
  const primaryUnit = inspectionUnit(spec) ?? "MM";
  const dualUnit = inspectionUnit(spec.dual) ?? "IN";
  return {
    primary: { ...getLimits({ ...spec, unit: primaryUnit }), unit: primaryUnit },
    dual: { ...getLimits({ ...spec.dual, type: spec.type, unit: dualUnit }), unit: dualUnit },
  };
}
