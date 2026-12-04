// Ported callout cases from scripts/verify-unit-parsing.mjs and scripts/verify-text-capture.mjs at e22fb30.
import { expect, test } from "vitest";
import { getLimits, getStatus, overallStatus, parseDimension } from "../src";

test.each([
  [".125 ±.005", "0.125", "±0.005", 1],
  ["R.125", "0.125", "", 1],
  ["Ø.125", "0.125", "", 1],
  ["∅.125", "0.125", "", 1],
  ["4X Ø.1250 +.005/-.002", "0.1250", "+0.005/-0.002", 4],
  ["2X R.125 +/-.0050", "0.125", "±0.0050", 2],
  ["2X .125", "0.125", "", 2],
  ["-.125 ±.005", "-0.125", "±0.005", 1],
  ["25.00 ±0.13", "25.00", "±0.13", 1],
  ["Ø12.00 +0.05/-0.02", "12.00", "+0.05/-0.02", 1],
  ["42.50 ±0.10", "42.50", "±0.10", 1],
  ["8.00 ±0.05", "8.00", "±0.05", 1],
  ["Ø25.00 +0.1/-0", "25.00", "+0.1/-0", 1],
  ["25,00 +,10-,05", "25.00", "+0.10/-0.05", 1],
  ["25 +0.1", "25", "+0.1", 1],
  ["25 -0.1", "25", "-0.1", 1],
  ["3 MAX", "3", "MAX", 1],
  ["0.5 min", "0.5", "MIN", 1],
])("parses %s", (text, nominal, tolerance, quantity) => {
  expect(parseDimension(text)).toEqual({ ok: true, dimension: { nominal, tolerance, quantity, dual: null } });
});

test.each([
  ["25.40 ±0.10 [1.000 ±.004]", "25.40", "±0.10", "MM", "1.000", "±0.004", "IN", 1],
  ["25.40 [1.000] ±0.10 [±.004]", "25.40", "±0.10", "MM", "1.000", "±0.004", "IN", 1],
  ["1.000 ±.004 [25.40 ±0.10]", "1.000", "±0.004", "IN", "25.40", "±0.10", "MM", 1],
  ["Ø12.00 +0.05/-0.02 [.472 +.002/-.001]", "12.00", "+0.05/-0.02", "MM", "0.472", "+0.002/-0.001", "IN", 1],
  ["4X 50.8 [2.000] MAX", "50.8", "MAX", "MM", "2.000", "MAX", "IN", 4],
  ['25.4 mm ±0.1 [1.000" ±0.004]', "25.4", "±0.1", "MM", "1.000", "±0.004", "IN", 1],
])("preserves both parts of %s", (text, nominal, tolerance, unit, dualNominal, dualTolerance, dualUnit, quantity) => {
  expect(parseDimension(text)).toEqual({
    ok: true,
    dimension: { nominal, tolerance, unit, quantity, dual: { nominal: dualNominal, tolerance: dualTolerance, unit: dualUnit } },
  });
});

test("uses the supplied drawing unit for a bare linear callout", () => {
  expect(parseDimension("25 ±0.1", "MM")).toMatchObject({ ok: true, dimension: { unit: "MM" } });
  expect(parseDimension('1" ±0.004', "MM")).toMatchObject({ ok: true, dimension: { unit: "IN" } });
});

test.each(["25.", "25,"])("preserves the printed metric unit after %s", (nominal) => {
  const result = parseDimension(`${nominal} mm ±0.1`);
  expect(result).toMatchObject({ ok: true, dimension: { unit: "MM" } });
  expect(parseDimension(`${nominal} mm ±0.1`, "IN")).toEqual(result);
  if (!result.ok) throw new Error(result.reason);
  expect(getLimits(result.dimension)).toEqual({ lsl: 24.9, usl: 25.1 });
  expect(getStatus({ ...result.dimension, samples: { 0: "25.1 mm" } }, 1)).toBe("OK");
});

test("resolves a unit printed on the first split offset", () => {
  const result = parseDimension("25 +0.1 mm/-0.1");
  expect(result).toEqual({
    ok: true,
    dimension: { nominal: "25", tolerance: "+0.1 mm/-0.1", unit: "MM", quantity: 1, dual: null },
  });
  expect(parseDimension("25 +0.1 mm/-0.1", "IN")).toEqual(result);
  if (!result.ok) throw new Error(result.reason);
  expect(getLimits(result.dimension)).toEqual({ lsl: 24.9, usl: 25.1 });
  expect(getStatus({ ...result.dimension, samples: { 0: "25.1 mm" } }, 1)).toBe("OK");
  expect(getStatus({ ...result.dimension, samples: { 0: "25.1 in" } }, 1)).toBe("NG");
});

test("passes a parsed angular requirement through the normal status path", () => {
  const result = parseDimension('0° 1′ +8.21″', "MM");
  if (!result.ok) throw new Error(result.reason);
  expect(result.dimension).toMatchObject({ nominal: "0° 1'", unit: "°", tolerance: '+8.21"' });
  expect(getStatus({ ...result.dimension, samples: { 0: '0° 1\' 8.21"' } }, 1)).toBe("OK");
  expect(getStatus({ ...result.dimension, samples: { 0: '0° 1\' 8.22"' } }, 1)).toBe("NG");
});

test.each([
  ["25.40 ±0.10 [1.000 ±.004]", 25.3, 25.5, "25.5 mm", "25.51 mm"],
  ["Ø12.00 +0.05/-0.02 [.472 +.002/-.001]", 11.98, 12.05, "12.05 mm", "12.06 mm"],
  ["1.000 ±.004 [25.40 ±0.10]", 0.996, 1.004, "1.004 in", "1.005 in"],
  ["12.00 MAX [.472 MAX]", "", 12, "12 mm", "12.01 mm"],
  ["12.01 mm ±0.06 [0.473 in ±0.0022]", 11.95, 12.07, "12.07 mm", "12.08 mm"],
  ["12.01 mm MIN [0.473 in MIN]", 12.01, "", "12.01 mm", "12.00 mm"],
  ["25.4000 mm ±0.0025 [1.000000 in ±0.000100]", 25.3975, 25.4025, "25.4025 mm", "25.4026 mm"],
  ["25.4 mm +0.0254/+0.03 [1.000 in +0.0005/+0.001]", 25.4254, 25.43, "25.43 mm", "25.4301 mm"],
  ["1.000 in +0.0005/+0.001 [25.4 mm +0.0254/+0.03]", 1.0005, 1.001, "1.001 in", "1.0011 in"],
] as const)("retains limits and drawing verdicts for %s", (text, lsl, usl, passing, failing) => {
  const result = parseDimension(text);
  if (!result.ok) throw new Error(result.reason);
  expect(getLimits(result.dimension)).toEqual({ lsl, usl });
  expect(overallStatus([{ ...result.dimension, samples: { 0: passing } }], 1)).toBe("PASS");
  expect(overallStatus([{ ...result.dimension, samples: { 0: failing } }], 1)).toBe("FAIL");
});

test("leaves a valid nominal with no tolerance OPEN", () => {
  const result = parseDimension("R25", "MM");
  if (!result.ok) throw new Error(result.reason);
  expect(getStatus({ ...result.dimension, samples: { 0: "25 mm" } }, 1)).toBe("OPEN");
});

test.each([
  [" ", "empty"],
  ["NOTE 1", "invalid-dimension"],
  ["25 ±R0.1", "invalid-dimension"],
  ["25 ±0.1 MAX", "invalid-dimension"],
  ["25 +0.1 MAX", "invalid-dimension"],
  ["25 0.1", "invalid-dimension"],
  ["25 mm ±0.1 in", "invalid-dimension"],
  ["25 +0.1 mm/-0.1 in", "invalid-dimension"],
  ["25 ±0.1 debris", "invalid-dimension"],
  ["45° 60' ±15'", "invalid-dimension"],
  ["0X Ø25 ±0.1", "invalid-quantity"],
  ["3.5X Ø25 ±0.1", "invalid-quantity"],
  ["1001X Ø25 ±0.1", "invalid-quantity"],
  ["2X 3X Ø25 ±0.1", "invalid-dimension"],
  ["25.4 mm ±0.1 [garbled]", "invalid-dual"],
  ["25.4 ±0.1 [1.000 ±garbled]", "invalid-dual"],
  ["25.4 mm ±0.1 [1.000][2.000]", "invalid-dual"],
  ["25.4 mm ±0.1 [1.000", "invalid-dual"],
  ["[1.000] 25.4 mm ±0.1", "invalid-dual"],
  ["25.4 mm ±0.1 []", "invalid-dual"],
  ["25.4 mm ±0.1 [2.000 in]", "inconsistent-dual"],
  ["25.4 mm ±0.1 [25.4 mm]", "inconsistent-dual"],
  ["25.4 MAX [1.000 MIN]", "inconsistent-dual"],
  ["25.4 MIN [1.000 MAX]", "inconsistent-dual"],
  ["25.4 mm +0.1/+0.2 [1.000 in -0.010/-0.020]", "inconsistent-dual"],
  ["1.000 in -0.010/-0.020 [25.4 mm +0.1/+0.2]", "inconsistent-dual"],
  ["25.4 mm ±0.01 [1.019 in ±0.001]", "inconsistent-dual"],
  ["25.4 mm ±1 [1.000 in ±0.004]", "inconsistent-dual"],
  ["1.000 in ±0.004 [25.4 mm ±1]", "inconsistent-dual"],
  ["25.4 mm MIN [1.019 in MIN]", "inconsistent-dual"],
  ["25.4 mm MAX [1.019 in MAX]", "inconsistent-dual"],
  ["25.4000 mm ±0.0020 [1.000000 in ±0.000100]", "inconsistent-dual"],
  ["25.4 mm ±0.0500 [1.00000 in ±0.00010]", "inconsistent-dual"],
  ["25.4000 mm ±0.0020 [1.019000 in]", "inconsistent-dual"],
])("rejects %j with %s and leaves the row OPEN", (text, reason) => {
  const result = parseDimension(text);
  expect(result).toEqual({ ok: false, reason });
  expect(getStatus(result.ok ? { ...result.dimension, samples: { 0: 25.4 } } : undefined, 1)).toBe("OPEN");
});
