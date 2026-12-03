import { linearConversionPlaces, MM_PER_INCH } from "../units/linear";
import type { InspectionSpec } from "../model/characteristic";
import { hasSpecifiedLimits, linearLimitRounding, nominalHalfStep, parseNominal, type DualInspectionLimits } from "./limits";

const mmFallback = 0.5 * 10 ** -linearConversionPlaces.MM;
const inchFallback = 0.5 * 10 ** -linearConversionPlaces.IN;

function roundoff(a: number, b: number): number {
  return Math.max(Math.abs(a), Math.abs(b)) * Number.EPSILON;
}

function endsBefore(end: number, start: number): boolean {
  // Allow floating-point roundoff when converted bounds meet at a single point.
  return start - end > roundoff(end, start);
}

function boundsAgree(mm: number | "", inches: number | "", allowance: number): boolean {
  if (mm === "" || inches === "") return mm === inches;
  const converted = mm / MM_PER_INCH;
  return Math.abs(converted - inches) <= allowance + roundoff(converted, inches);
}

export function hasConsistentDualSpec(spec: InspectionSpec, { primary, dual }: DualInspectionLimits): boolean {
  if (!spec.dual) return true;
  if (!dual) return false;

  const primaryIsMetric = primary.unit === "MM";
  const [mm, inches] = primaryIsMetric ? [primary, dual] : [dual, primary];
  if (mm.unit !== "MM" || inches.unit !== "IN") return false;
  const [mmSpec, inchSpec] = primaryIsMetric ? [spec, spec.dual] : [spec.dual, spec];
  const mmNominal = parseNominal(mmSpec.nominal, "MM");
  const inchNominal = parseNominal(inchSpec.nominal, "IN");
  if (mmNominal === null || inchNominal === null) return false;
  const mmNominalRounding = nominalHalfStep(mmSpec, mmFallback) / MM_PER_INCH;
  const inchNominalRounding = nominalHalfStep(inchSpec, inchFallback);
  if (!boundsAgree(mmNominal, inchNominal, mmNominalRounding + inchNominalRounding)) return false;
  if (!hasSpecifiedLimits(spec.dual)) return true;
  if (dual.lsl === "" && dual.usl === "") return false;
  if (!hasSpecifiedLimits(spec)) return true;

  const mmRounding = linearLimitRounding(mmSpec, "MM", mmFallback);
  const inchRounding = linearLimitRounding(inchSpec, "IN", inchFallback);
  const nominalRounding = (mmRounding.usesNominal ? mmNominalRounding : 0) + (inchRounding.usesNominal ? inchNominalRounding : 0);
  const lowerRounding = mmRounding.lsl / MM_PER_INCH + inchRounding.lsl;
  const upperRounding = mmRounding.usl / MM_PER_INCH + inchRounding.usl;
  if (!boundsAgree(mm.lsl, inches.lsl, nominalRounding + lowerRounding) ||
      !boundsAgree(mm.usl, inches.usl, nominalRounding + upperRounding)) return false;

  if (mm.usl === "" || inches.lsl === "" || inches.usl === "" || mm.lsl === "") return true;
  const lower = mm.lsl / MM_PER_INCH;
  const upper = mm.usl / MM_PER_INCH;
  if (endsBefore(upper, inches.lsl) || endsBefore(inches.usl, lower)) return false;

  // A rounded nominal translates the interval. Only the offsets can explain a width difference.
  const widthDifference = (upper - lower) - (inches.usl - inches.lsl);
  const widthRoundoff = roundoff(upper, inches.usl) + roundoff(lower, inches.lsl);
  return Math.abs(widthDifference) <= lowerRounding + upperRounding + widthRoundoff;
}
