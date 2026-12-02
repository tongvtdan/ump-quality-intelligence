// Ported from the unit conversion, default-unit, and dual-dimension parts of
// scripts/verify-unit-parsing.mjs at e22fb30. The dimension-text parts move
// with the parsing slice. scripts/verify-drawing-units.mjs and
// scripts/verify-shared-drawing-units.mjs are browser and persistence checks
// and move with M2 and M5, not with the pure core.
import { describe, expect, test } from "vitest";
import {
  convertLinearValue,
  convertToleranceString,
  formatDecimalToDms,
  getDefaultUnit,
  getDualLimits,
  getLimits,
  getStatus,
  isDualDimensionConsistent,
  normalizeUnitSystem,
  parseAngleToArcseconds,
} from "../src";

describe("unit system defaults", () => {
  test("inch maps to IN, everything else to MM", () => {
    expect(getDefaultUnit("inch")).toBe("IN");
    expect(getDefaultUnit("metric")).toBe("MM");
    expect(getDefaultUnit(undefined)).toBe("MM");
    expect(normalizeUnitSystem("invalid")).toBe("metric");
    expect(normalizeUnitSystem("inch")).toBe("inch");
  });
});

describe("convertLinearValue", () => {
  test.each([
    [25.4, "MM", "IN", 1],
    [1, "IN", "MM", 25.4],
    [0.1, "MM", "IN", 0.0039],
    ["25.4", "mm", "in", 1],
    [12, "MM", "MM", 12],
    [0, "MM", "IN", 0],
    [-25.4, "MM", "IN", -1],
    ["1,5", "IN", "MM", 38.1],
    ["5e-1", "MM", "IN", 0.0197],
    ["1.", "IN", "MM", 25.4],
    [".5", "IN", "MM", 12.7],
    ["+.5", "IN", "MM", 12.7],
  ])("%s %s to %s is %s", (value, from, to, expected) => {
    expect(convertLinearValue(value, from, to)).toBe(expected);
  });

  test("honors an explicit decimal count", () => {
    expect(convertLinearValue(1, "MM", "IN", 2)).toBe(0.04);
    expect(convertLinearValue(1, "MM", "IN", 0)).toBe(0);
  });

  test.each([-1, 101, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "returns null for invalid decimal count %s instead of throwing or coercing",
    (decimals) => {
      expect(convertLinearValue(1, "MM", "IN", decimals)).toBeNull();
    },
  );

  test.each([
    ["unreadable text", "abc", "MM", "IN"],
    ["trailing junk", "12abc", "MM", "IN"],
    ["empty", "", "MM", "IN"],
    ["hex", "0x10", "MM", "IN"],
    ["blank", "   ", "MM", "IN"],
    ["boolean", true, "MM", "IN"],
    ["array", [], "MM", "IN"],
    ["null", null, "MM", "IN"],
    ["NaN", Number.NaN, "MM", "IN"],
    ["Infinity", Number.POSITIVE_INFINITY, "MM", "IN"],
    ["angle unit", 90, "°", "MM"],
    ["unknown unit", 5, "FT", "MM"],
    ["same unsupported unit", 5, "°", "°"],
  ])("returns null for %s, never an unconverted value", (_name, value, from, to) => {
    expect(convertLinearValue(value as never, from, to)).toBeNull();
  });
});

describe("convertToleranceString", () => {
  test.each([
    ["±0.10", "MM", "IN", "±0.0039"],
    ["MAX", "MM", "IN", "MAX"],
    ["MIN", "IN", "MM", "MIN"],
    ["", "MM", "IN", ""],
    ["+0.05/-0.02", "MM", "IN", "+0.002/-0.0008"],
    ["+0.002/-0.001", "IN", "MM", "+0.051/-0.025"],
    ["±0.005", "IN", "MM", "±0.127"],
    ["+0.10", "MM", "IN", "+0.0039"],
    ["±0.10", "MM", "MM", "±0.10"],
    ["+0.05/+0.02", "MM", "IN", "+0.002/+0.0008"],
    ["-0.05/-0.02", "MM", "IN", "-0.002/-0.0008"],
    ["-0.02/+0.05", "MM", "IN", "-0.0008/+0.002"],
    ["0.1", "MM", "IN", "±0.0039"],
    ["+/-0.1", "MM", "IN", "±0.0039"],
    ["+-0.1", "MM", "IN", "±0.0039"],
    ["+0.1,-0.1", "MM", "IN", "+0.0039/-0.0039"],
    ["+0.1 -0.1", "MM", "IN", "+0.0039/-0.0039"],
    ["±0.1 MM", " mm ", "in", "±0.0039"],
    ['±0.005"', "IN", "MM", "±0.127"],
    ["+0.05mm/-0.02mm", "MM", "IN", "+0.002/-0.0008"],
    ["0/+0.05", "MM", "IN", "0/+0.002"],
    ["-0/+0", "MM", "IN", "-0/+0"],
    ["0.1 max", "MM", "IN", "0.0039 MAX"],
    ["-0,1 MM mIn", "MM", "IN", "-0.0039 MIN"],
    ["min", "MM", "IN", "MIN"],
  ])("%s %s to %s is %s", (text, from, to, expected) => {
    expect(convertToleranceString(text, from, to)).toBe(expected);
  });

  test.each([
    ["±5e-1", "MM", "IN", "±0.0197"],
    ["±1e-3", "IN", "MM", "±0.025"],
    ["+5e-1/-2e-1", "MM", "IN", "+0.0197/-0.0079"],
    ["±0,5", "MM", "IN", "±0.0197"],
  ])("converts exponent and comma notation: %s %s to %s is %s", (text, from, to, expected) => {
    expect(convertToleranceString(text, from, to)).toBe(expected);
  });

  test.each([
    "±abc", "+x/-y", "see note", "±0.1abc", "±0.1 MAX", "+0.1/-0.1/0.2",
    "±", "/", "+0.1/", "0.05/0.02", "+0.05/0.02", "±-0.1", '±0.1"', "R0.1 MAX",
  ])(
    "returns null for unconvertible text %s so the caller cannot misapply it",
    (text) => {
      expect(convertToleranceString(text, "MM", "IN")).toBeNull();
    },
  );

  test("returns null when the unit pair is unsupported", () => {
    expect(convertToleranceString("±0.5", "°", "MM")).toBeNull();
    expect(convertToleranceString("±0.5", "MM", "°")).toBeNull();
  });

  test("passes through limit markers and validates text even when units match", () => {
    expect(convertToleranceString("MAX", "°", "MM")).toBe("MAX");
    expect(convertToleranceString("±abc", "MM", "MM")).toBeNull();
    expect(convertToleranceString("±0.1", "°", "°")).toBeNull();
    expect(convertToleranceString("±1e308", "IN", "MM")).toBeNull();
  });

  // Regression for review finding F1. A millimetre tolerance of 0.5 must never
  // be applied as 0.5 inch after the nominal converts to inches.
  test("a converted row is judged against the converted tolerance, not the printed one", () => {
    const nominal = convertLinearValue("25.4", "MM", "IN");
    const tolerance = convertToleranceString("±5e-1", "MM", "IN");
    expect(nominal).toBe(1);
    expect(tolerance).toBe("±0.0197");
    const row = { type: "dimension" as const, unit: "IN", nominal: String(nominal), tolerance: tolerance ?? "" };
    expect(getLimits(row)).toEqual({ lsl: 0.9803, usl: 1.0197 });
    expect(getStatus({ ...row, samples: { 0: "1.4" } }, 1)).toBe("NG");
    expect(getStatus({ ...row, samples: { 0: "1.01" } }, 1)).toBe("OK");
  });

  test.each(["±0.1 MAX", "0.05/0.02"])("keeps a row with invalid tolerance %s OPEN", (text) => {
    const tolerance = convertToleranceString(text, "MM", "IN");
    expect(tolerance).toBeNull();
    const row = { type: "dimension" as const, unit: "IN", nominal: "1", tolerance: tolerance ?? "", samples: { 0: "1.0015" } };
    expect(getStatus(row, 1)).toBe("OPEN");
  });

  test("preserves the verdicts exposed by the sign and symmetry regressions", () => {
    const row = { type: "dimension" as const, unit: "IN", nominal: "1" };
    const positivePair = convertToleranceString("+0.05/+0.02", "MM", "IN");
    const symmetric = convertToleranceString("0.1", "MM", "IN");
    expect(getStatus({ ...row, tolerance: positivePair, samples: { 0: "1" } }, 1)).toBe("NG");
    expect(getStatus({ ...row, tolerance: symmetric, samples: { 0: "0.999" } }, 1)).toBe("OK");
  });

  test("preserves source limits within rounding across tolerance forms", () => {
    const magnitudes = ["0", ".00001", "0.05", "0,1", "0.16", "2e-1", "1.25"];
    const texts = ["", "max", "min", "±junk", "±0.1 MAX", "1e400", "R0.1"];
    for (const a of magnitudes) {
      texts.push(a, `±${a}`, `+/-${a}`, `+-${a}`, `+${a}`, `-${a}`, `${a} MM MAX`, `-${a} min`);
      for (const b of magnitudes) {
        texts.push(`+${a}/+${b}`, `-${a}/-${b}`, `-${a}/+${b}`, `+${a},-${b}`, `+${a} -${b}`, `${a}/${b}`);
      }
    }

    for (const nominal of [-25.4, 0, 25.4]) {
      for (const text of texts) {
        const tolerance = convertToleranceString(text, "MM", "IN");
        const source = getLimits({ nominal, tolerance: text, unit: "MM" });
        const label = `${nominal} MM with ${JSON.stringify(text)}`;
        if (source.lsl === "" && source.usl === "") {
          expect(tolerance, label).toBe(text === "" ? "" : null);
          continue;
        }
        expect(tolerance, label).not.toBeNull();
        const converted = getLimits({ nominal: nominal / 25.4, tolerance, unit: "IN" });
        for (const bound of ["lsl", "usl"] as const) {
          if (source[bound] === "") {
            expect(converted[bound], label).toBe("");
          } else {
            expect(typeof converted[bound], label).toBe("number");
            expect(Math.abs(Number(converted[bound]) - source[bound] / 25.4), label).toBeLessThanOrEqual(0.00005 + 1e-15);
          }
        }
      }
    }
  });
});

describe("isDualDimensionConsistent", () => {
  test("accepts matching metric and inch nominals", () => {
    const result = isDualDimensionConsistent({ nominal: "25.40", unit: "MM" }, { nominal: "1.000", unit: "IN" });
    expect(result.consistent).toBe(true);
    expect(result.expectedSecondaryNominal).toBe(1);
  });

  test("flags a mismatch", () => {
    const result = isDualDimensionConsistent({ nominal: "25.40", unit: "MM" }, { nominal: "2.000", unit: "IN" });
    expect(result).toMatchObject({ consistent: false, expectedSecondaryNominal: 1, difference: 1 });
  });

  test("accepts just inside the epsilon and rejects just beyond it", () => {
    expect(isDualDimensionConsistent({ nominal: 25.4, unit: "MM" }, { nominal: 1.0199, unit: "IN" }).consistent).toBe(true);
    expect(isDualDimensionConsistent({ nominal: 25.4, unit: "MM" }, { nominal: 1.0201, unit: "IN" }).consistent).toBe(false);
  });

  test("infers the secondary unit from the primary", () => {
    expect(isDualDimensionConsistent({ nominal: 1, unit: "IN" }, { nominal: 25.4 }).consistent).toBe(true);
    expect(isDualDimensionConsistent({ nominal: 25.4 }, { nominal: 1 }).consistent).toBe(true);
  });

  test("has nothing to check without a secondary dimension", () => {
    expect(isDualDimensionConsistent({ nominal: "25.4", unit: "MM" }, null).consistent).toBe(true);
    expect(isDualDimensionConsistent(undefined, { nominal: "1", unit: "IN" }).consistent).toBe(true);
  });

  test.each([
    ["unreadable secondary", { nominal: "25.4", unit: "MM" }, { nominal: "abc", unit: "IN" }],
    ["empty secondary", { nominal: "25.4", unit: "MM" }, { nominal: "", unit: "IN" }],
    ["unreadable primary", { nominal: "x", unit: "MM" }, { nominal: "1", unit: "IN" }],
  ])("is inconsistent for %s, so the row stays OPEN", (_name, primary, secondary) => {
    expect(isDualDimensionConsistent(primary, secondary)).toMatchObject({ consistent: false, reason: "unreadable-nominal" });
  });

  test("is inconsistent when the units cannot be compared", () => {
    expect(isDualDimensionConsistent({ nominal: 90, unit: "°" }, { nominal: 1, unit: "IN" })).toMatchObject({
      consistent: false,
      reason: "unsupported-units",
    });
  });
});

describe("dual limits and status with inch and metric parts", () => {
  test("getDualLimits keeps each unit's limits", () => {
    const limits = getDualLimits({
      type: "dimension",
      unit: "MM",
      nominal: "25.40",
      tolerance: "±0.10",
      dual: { unit: "IN", nominal: "1.000", tolerance: "±0.004" },
    });
    expect(limits.primary).toEqual({ usl: 25.5, lsl: 25.3, unit: "MM" });
    expect(limits.dual).toEqual({ usl: 1.004, lsl: 0.996, unit: "IN" });
  });

  test("status does not depend on the row unit label", () => {
    const row = { type: "dimension", nominal: "0.125", tolerance: "±0.005", samples: { 0: "0.130" } };
    expect(getStatus({ ...row, unit: "IN" }, 1)).toBe("OK");
    expect(getStatus({ ...row, unit: "MM" }, 1)).toBe("OK");
    expect(getStatus({ ...row, samples: { 0: "0.131" } }, 1)).toBe("NG");
    expect(getStatus({ ...row, samples: {} }, 1)).toBe("OPEN");
    expect(getStatus({ ...row, nominal: "" }, 1)).toBe("OPEN");
  });
});

describe("formatDecimalToDms", () => {
  test.each([
    [45.5, false, "45° 30'"],
    [45, false, "45°"],
    [45.51, true, '45° 30\' 36"'],
    [45.5, true, "45° 30'"],
    [0, false, "0°"],
    [-45.5, false, "-45° 30'"],
    [0.5, false, "0° 30'"],
    [44.99999, false, "45°"],
    [44.99999, true, "45°"],
    [29.9999, true, "30°"],
    ["45.5", false, "45° 30'"],
  ])("%s (seconds %s) formats as %s", (value, seconds, expected) => {
    expect(formatDecimalToDms(value, seconds)).toBe(expected);
  });

  test.each([null, undefined, "", "   ", "abc", "0x10", "1e", "12abc", true, false, [], {}, Number.NaN, Number.POSITIVE_INFINITY])("returns empty text for %s", (value) => {
    expect(formatDecimalToDms(value as never)).toBe("");
  });

  test("round-trips through the exact angle parser", () => {
    for (const text of ["45° 30' 36\"", "12° 5'", "0° 1' 8\""]) {
      const arcseconds = parseAngleToArcseconds(text);
      expect(arcseconds).not.toBeNull();
      const degrees = Number(arcseconds!.coefficient) / 10 ** arcseconds!.places / 3600;
      expect(formatDecimalToDms(degrees, true)).toBe(text);
    }
  });
});
