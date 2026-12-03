// Adapted from parseDimension and getDimensionCaptureError in src/lib/utils.js at e22fb30.
import { hasConsistentDualSpec } from "../inspection/dual";
import { decimal, getDualLimits, getLimits, inspectionUnit, parseNominal } from "../inspection/limits";
import { isValidOccurrenceQuantity } from "../occurrences/completeness";
import type { LinearUnit } from "../units/linear";

type DimensionUnit = LinearUnit | "°";

interface DimensionPart {
  nominal: string;
  tolerance: string;
  unit?: DimensionUnit;
}

export interface ParsedDimension extends DimensionPart {
  quantity: number;
  dual: DimensionPart | null;
}

export type DimensionParseResult =
  | { ok: true; dimension: ParsedDimension }
  | { ok: false; reason: "empty" | "invalid-quantity" | "invalid-dimension" | "invalid-dual" | "inconsistent-dual" };

const repeatPrefix = new RegExp("^(" + decimal + ")\\s*[x×]\\s*", "i");
const linearNominal = new RegExp('^[Ø∅R]?\\s*([+-]?)\\s*(' + decimal + ')(?:\\s*(?:MM|IN|"))?', "i");
const degrees = "\\s*(?:°|deg\\b)";
const minutes = "\\s*" + decimal + "\\s*(?:'|min\\b)";
const seconds = '\\s*' + decimal + '\\s*(?:"|sec\\b)';
const angularNominal = new RegExp(
  "^[+-]?\\s*" + decimal + "(?:" + degrees + "(?:" + minutes + ")?|\\s*')(?:" + seconds + ")?",
  "i",
);
const compactOffsets = new RegExp("^(\\+\\s*" + decimal + ")\\s*(-\\s*" + decimal + ")$", "i");
const toleranceStart = /^(?:[±+-]|MAX$|MIN$)/i;

function normalizeDecimals(text: string): string {
  return text
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/([±+-])\s+(?=\d|[.,]\d)/g, "$1")
    .replace(/(^|[±+/\s-])[.,](?=\d)/g, "$10.");
}

function parsePart(text: string, defaultUnit?: LinearUnit): DimensionPart | null {
  const angle = angularNominal.exec(text);
  const [token, sign, magnitude] = angle ?? linearNominal.exec(text) ?? [];
  if (!token) return null;

  const nominal = normalizeDecimals(angle ? token.replace(/\s*(?:°|deg)$/i, "") : sign + magnitude);
  const suffix = text.slice(token.length).trim();
  if (suffix && (!toleranceStart.test(suffix) || /\s(?:MAX|MIN)$/i.test(suffix))) return null;
  const tolerance = normalizeDecimals(suffix.replace(/^\+\s*[/\\-]?\s*-\s*/, "±").replace(compactOffsets, "$1/$2"))
    .replace(/^(?:max|min)$/i, (bound) => bound.toUpperCase());
  const inferred = angle ? "°" : inspectionUnit({ nominal: token, tolerance });
  const unit = inferred === "MM" || inferred === "IN" || inferred === "°" ? inferred : defaultUnit;
  const part: DimensionPart = { nominal, tolerance, ...(unit ? { unit } : {}) };
  if (parseNominal(token, unit) === null) return null;
  if (tolerance) {
    const { lsl, usl } = getLimits(part);
    if (lsl === "" && usl === "") return null;
  }
  return part;
}

function otherLinearUnit(unit: LinearUnit): LinearUnit {
  return unit === "MM" ? "IN" : "MM";
}

function resolveDualUnits(primary: DimensionPart, secondary: DimensionPart): [LinearUnit, LinearUnit] | null {
  if (primary.unit === "°" || secondary.unit === "°") return null;
  if (primary.unit) return [primary.unit, secondary.unit ?? otherLinearUnit(primary.unit)];
  if (secondary.unit) return [otherLinearUnit(secondary.unit), secondary.unit];

  const ratio = Math.abs(Number(primary.nominal) / Number(secondary.nominal));
  if (ratio >= 15 && ratio <= 35) return ["MM", "IN"];
  if (ratio >= 0.025 && ratio <= 0.065) return ["IN", "MM"];
  return null;
}

export function parseDimension(input: string, defaultUnit?: LinearUnit): DimensionParseResult {
  const text = input.replace(/\s+/g, " ").replace(/[′’]/g, "'").replace(/[″“”]|''/g, '"').trim();
  if (!text) return { ok: false, reason: "empty" };

  const repeat = repeatPrefix.exec(text);
  const quantity = repeat ? Number(repeat[1].replace(",", ".")) : 1;
  if (repeat && (!/^\d+$/.test(repeat[1]) || !isValidOccurrenceQuantity(quantity))) {
    return { ok: false, reason: "invalid-quantity" };
  }
  const callout = text.slice(repeat?.[0].length ?? 0);
  const brackets = [...callout.matchAll(/\[([^\[\]]+)\]/g)];
  const primaryText = callout.replace(/\[[^\[\]]+\]/g, " ").trim();
  if (brackets[0]?.index === 0 || /[\[\]]/.test(primaryText) || brackets.length > 2 ||
      (brackets.length === 2 && !toleranceStart.test(brackets[1][1].trim()))) {
    return { ok: false, reason: "invalid-dual" };
  }

  const primary = parsePart(primaryText, brackets.length ? undefined : defaultUnit);
  if (!primary) return { ok: false, reason: "invalid-dimension" };
  if (!brackets.length) return { ok: true, dimension: { ...primary, quantity, dual: null } };

  const secondary = parsePart(brackets.map((match) => match[1].trim()).join(" "));
  if (!secondary) return { ok: false, reason: "invalid-dual" };
  const units = resolveDualUnits(primary, secondary);
  if (!units || units[0] === units[1]) return { ok: false, reason: "inconsistent-dual" };
  const [unit, dualUnit] = units;
  const dual = { ...secondary, unit: dualUnit };
  if (!dual.tolerance && (primary.tolerance === "MAX" || primary.tolerance === "MIN")) {
    dual.tolerance = primary.tolerance;
  }
  const dimension = { ...primary, unit, quantity, dual };
  if (!hasConsistentDualSpec(dimension, getDualLimits(dimension))) {
    return { ok: false, reason: "inconsistent-dual" };
  }
  return { ok: true, dimension };
}
