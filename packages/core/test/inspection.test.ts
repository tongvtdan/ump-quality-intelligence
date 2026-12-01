// Ported from scripts/verify-inspection-math.mjs at e22fb30.
import { describe, expect, test } from "vitest";
import { getDualLimits, getLimits, getStatus, overallProjectStatus, overallStatus, parseNumber } from "../src";
import type { InspectionCharacteristic } from "../src";

describe("parseNumber", () => {
  test.each([
    [null, null], [undefined, null], ["", null], ["   ", null], ["abc", null],
    [0, 0], ["0", 0], [25.4, 25.4], ["25.4", 25.4], ["25,4", 25.4],
    [".125", 0.125], ["-.125", -0.125], ["+0.05", 0.05], ["-0.05", -0.05],
    ["25 MAX", 25], ["0.5 MIN", 0.5], ["±15'", 0.25], ["45°", 45],
    ["45° 30'", 45.5], ['45° 30\' 36"', 45.51], ["30'", 0.5], ["15'", 0.25],
    ["-45° 30'", -45.5], ["+15'", 0.25], ["-15'", -0.25], ["45.5°", 45.5],
    ["45.5", 45.5], ["45° 30' MAX", 45.5], ["30° MIN", 30],
    [NaN, null], [Infinity, null], ["10junk", null], ["2/3", null], ["1e-7", 1e-7],
  ])("parses %s as %s", (input, expected) => {
    expect(parseNumber(input)).toBe(expected);
  });

  test.each([
    ['1.5"', "IN", 1.5], ['36"', "°", 0.01], ['18"', "DEG", 0.005],
    ["12 mm", "IN", null], ["12°", "MM", null], ["12 in", "°", null],
  ])("parses %s in unit context %s as %s", (input, unit, expected) => {
    expect(parseNumber(input, unit)).toBe(expected);
  });
});

describe("getLimits", () => {
  test.each([
    [25, 0.13, 24.87, 25.13],
    ["25.00", "±0.13", 24.87, 25.13],
    ["25.00", "+/-0.13", 24.87, 25.13],
    ["25.00", "+/- 0.13", 24.87, 25.13],
    ["0.125", "±0.005", 0.12, 0.13],
    ["0.12500", "±0.00025", 0.12475, 0.12525],
    [-10, 0.5, -10.5, -9.5],
    [0, 0.1, -0.1, 0.1],
    [0.3, 0.2, 0.1, 0.5],
    [1, 0, 1, 1],
    [1, 0.0000001, 0.9999999, 1.0000001],
    ["12.00", "+0.05/-0.02", 11.98, 12.05],
    ["12.00", "+0.05 / -0.02", 11.98, 12.05],
    ["12.00", "+0.05 -0.02", 11.98, 12.05],
    ["12.00", "-0.02/+0.05", 11.98, 12.05],
    ["12.00", "+0.05/-0", 12, 12.05],
    ["12.00", "+0.05/0", 12, 12.05],
    ["12.00", "+0/-0.05", 11.95, 12],
    ["12.00", "0/-0.05", 11.95, 12],
    ["50.00", "+0.05/+0.01", 50.01, 50.05],
    ["50.00", "-0.01/-0.05", 49.95, 49.99],
    ["10.00", "+0.05", 10, 10.05],
    ["10.00", "-0.05", 9.95, 10],
    [25, "3 MAX", "", 3],
    [0, "0.5 MIN", 0.5, ""],
    ["", "3 MAX", "", 3],
    ["", "0.5 MIN", 0.5, ""],
    ["25", "MAX", "", 25],
    ["0.5", "MIN", 0.5, ""],
    ["25 MAX", "", "", 25],
    ["0.5 MIN", "", 0.5, ""],
    ["R0.5 MAX", "", "", 0.5],
    [0, "MAX", "", 0],
  ])("calculates %s with tolerance %s", (nominal, tolerance, lsl, usl) => {
    expect(getLimits({ nominal, tolerance })).toEqual({ lsl, usl });
  });

  test.each([
    null,
    {},
    { nominal: "", tolerance: "0.1" },
    { nominal: "25", tolerance: "" },
    { nominal: "ABC", tolerance: "±0.1" },
    { nominal: "NOTE 1", tolerance: "0.1", type: "note" },
    { nominal: "BURR FREE", tolerance: "0.1", type: "visual" },
    { nominal: "10", tolerance: "+0.5/" },
    { nominal: "10", tolerance: "+0.5/-bad" },
    { nominal: "10", tolerance: "±0.5junk" },
    { nominal: "10", tolerance: "MAX?" },
    { nominal: "10", tolerance: "damage 3 MAX" },
    { nominal: "10 MIN", tolerance: "MAX" },
    { nominal: "10 MAX", tolerance: "±0.5" },
    { nominal: "45° 70'", tolerance: "±15'", unit: "°" },
    { nominal: "10mm", tolerance: "0.5in", unit: "MM" },
    { nominal: 1e308, tolerance: 1e308 },
  ] satisfies (InspectionCharacteristic | null)[])("leaves limits blank for %j", (input) => {
    expect(getLimits(input)).toEqual({ usl: "", lsl: "" });
  });

  test.each([
    ["45° 30'", "±15'", 45.25, 45.75],
    ['45° 30\' 36"', '±18"', 45.505, 45.515],
    ["30° 15'", "+10'/-5'", 1810 / 60, 1825 / 60],
    ["45° 30'", "MAX", "", 45.5],
    ["30°", "MIN", 30, ""],
    ["45° 30'", "+15'", 45.5, 45.75],
    ["45° 30'", "-15'", 45.25, 45.5],
    ["0.011°", "0", 0.011, 0.011],
    ["0.011°", '+1"', 0.011, 0.011277777777777778],
  ])("calculates an angular limit for %s with tolerance %s", (nominal, tolerance, lsl, usl) => {
    expect(getLimits({ nominal, tolerance, unit: "°" })).toEqual({ lsl, usl });
  });
});

test("getDualLimits calculates each limit in its own unit", () => {
  expect(getDualLimits({
    nominal: "25.40",
    tolerance: "±0.10",
    unit: "MM",
    dual: { nominal: "1.000", tolerance: "±0.004", unit: "IN" },
  })).toEqual({
    primary: { usl: 25.5, lsl: 25.3, unit: "MM" },
    dual: { usl: 1.004, lsl: 0.996, unit: "IN" },
  });

  expect(getDualLimits({ nominal: 10, tolerance: 0.5 })).toEqual({
    primary: { usl: 10.5, lsl: 9.5 },
    dual: null,
  });
  expect(getDualLimits({
    nominal: 10,
    tolerance: 0.5,
    dual: { nominal: 0, tolerance: 0 },
  })).toEqual({
    primary: { usl: 10.5, lsl: 9.5, unit: "MM" },
    dual: { usl: 0, lsl: 0, unit: "IN" },
  });
});

const base = { type: "dimension", nominal: "25.00", tolerance: "±0.10" } as const;
const passing = { ...base, samples: { 0: 25 } };
const failing = { ...base, samples: { 0: 26 } };

describe("getStatus", () => {
  test.each([
    [undefined, 1, "OPEN"],
    [{}, 1, "OPEN"],
    [{ 0: "" }, 1, "OPEN"],
    [{ 0: "   " }, 1, "OPEN"],
    [{ 0: null }, 1, "OPEN"],
    [{ 0: 25 }, 0, "OPEN"],
    [{ 0: 25 }, -1, "OPEN"],
    [{ 0: 25 }, 1.5, "OPEN"],
    [{ 0: 25 }, Infinity, "OPEN"],
    [{ 0: "25.10" }, 1, "OK"],
    [{ 0: "24.90" }, 1, "OK"],
    [{ 0: "25.00" }, 1, "OK"],
    [{ 0: "25.101" }, 1, "NG"],
    [{ 0: "24.899" }, 1, "NG"],
    [{ 0: "25.1000000001" }, 1, "NG"],
    [{ 0: "BAD_DATA" }, 1, "NG"],
    [{ 0: "25 BAD_DATA" }, 1, "NG"],
    [{ 0: "25 MAX" }, 1, "NG"],
    [{ 0: NaN }, 1, "NG"],
    [{ 0: "25.00" }, 3, "OPEN"],
    [{ 0: "25.00", 1: "25.05" }, 3, "OPEN"],
    [{ 0: "25.00", 1: "25.05", 2: "24.95" }, 3, "OK"],
    [{ 0: "25.00", 1: "25.50" }, 3, "NG"],
    [{ 0: "25.00", 2: "26.00" }, 1, "OK"],
    [{ 0: "25.00" }, Number.MAX_SAFE_INTEGER, "OPEN"],
  ] satisfies [InspectionCharacteristic["samples"], number, string][])(
    "evaluates samples %j with %s required as %s",
    (samples, sampleCount, expected) => {
      expect(getStatus({ ...base, samples }, sampleCount)).toBe(expected);
    },
  );

  test.each([
    ["3", "MAX", 2.99, "OK"], ["3", "MAX", 3, "OK"], ["3", "MAX", 3.01, "NG"],
    ["0.5", "MIN", 0.5, "OK"], ["0.5", "MIN", 1, "OK"], ["0.5", "MIN", 0.49, "NG"],
    ["0", "MIN", 0, "OK"], ["0", "MAX", 0.01, "NG"], ["0", "garbage", 0, "OPEN"],
  ])("evaluates %s %s with reading %s as %s", (nominal, tolerance, sample, expected) => {
    expect(getStatus({ nominal, tolerance, samples: { 0: sample } }, 1)).toBe(expected);
  });

  test.each(["±R0.1", "+Ø0.1/-0.1", "R0.1 MAX"])("keeps a geometry prefix in tolerance %s OPEN", (tolerance) => {
    const characteristic = { nominal: "25", tolerance, unit: "MM", samples: { 0: "25" } };
    expect(getLimits(characteristic)).toEqual({ lsl: "", usl: "" });
    expect(getStatus(characteristic, 1)).toBe("OPEN");
  });

  test("rejects a reading that supplies an angular unit absent from the specification", () => {
    const samples = { 0: "25°" };
    expect(getStatus({ nominal: "25", tolerance: "0.13", samples }, 1)).toBe("NG");
    expect(getStatus({ nominal: "25°", tolerance: "0.13", samples }, 1)).toBe("OK");
  });

  describe.each(["note", "visual"] as const)("%s characteristics", (type) => {
    test.each([
      [{}, 1, "OPEN"],
      [{ 0: "OK" }, 1, "OK"],
      [{ 0: "ok" }, 1, "OK"],
      [{ 0: "NG" }, 1, "NG"],
      [{ 0: "OTHER" }, 1, "NG"],
      [{ 0: "OK" }, 2, "OPEN"],
      [{ 0: "OK", 1: "OK" }, 2, "OK"],
      [{ 0: "OK", 1: "NG" }, 2, "NG"],
    ])("evaluates %j with %s required as %s", (samples, sampleCount, expected) => {
      expect(getStatus({ type, samples }, sampleCount)).toBe(expected);
    });
  });

  test.each([
    ["45° 30'", "OK"], ["45.5", "OK"], ["45° 45'", "OK"], ["45° 15'", "OK"],
    ["45.75", "OK"], ["45.25", "OK"], ["45° 46'", "NG"], ["45° 14'", "NG"],
    ["45.76", "NG"], ["45.24", "NG"], ["", "OPEN"],
  ])("evaluates angular reading %s as %s", (sample, expected) => {
    const characteristic = { nominal: "45° 30'", tolerance: "±15'", unit: "°" };
    const samples = { 0: sample };
    expect(getStatus({ ...characteristic, samples }, 1)).toBe(expected);
  });

  test("handles incomplete angular readings and exact boundaries at repeating decimals", () => {
    const characteristic = { nominal: "30° 15'", tolerance: "+10'/-5'", unit: "°" };
    expect(getStatus({ ...characteristic, samples: { 0: "30° 15'" } }, 2)).toBe("OPEN");
    expect(getStatus({ ...characteristic, samples: { 0: "30° 10'", 1: "30° 25'" } }, 2)).toBe("OK");
    expect(getStatus({ ...characteristic, samples: { 0: "30° 25' 0.001\"" } }, 1)).toBe("NG");
  });

  test("keeps a decimal-degree measurement exactly on the limit", () => {
    expect(getStatus({ nominal: "0.011°", tolerance: 0, samples: { 0: 0.011 } }, 1)).toBe("OK");
    expect(getStatus({ nominal: "0.011°", tolerance: '+1"', samples: { 0: 0.011 } }, 1)).toBe("OK");
    expect(getStatus({ nominal: "0.011°", tolerance: 0, samples: { 0: `0° 0' 39.6"` } }, 1)).toBe("OK");
    expect(getStatus({ nominal: "0.011°", tolerance: 0, samples: { 0: `0° 0' 39.600001"` } }, 1)).toBe("NG");
  });

  test.each([
    ["0° 1'", '±8.21"', `0° 0' 51.79"`, `0° 1' 8.21"`, `0° 0' 51.789999"`, `0° 1' 8.210001"`],
    ["0° 0.03'", '+7"', `0° 0' 1.8"`, `0° 0' 8.8"`, `0° 0' 1.799999"`, `0° 0' 8.800001"`],
  ])("compares exact angular limits for %s / %s", (nominal, tolerance, lower, upper, below, above) => {
    const spec = { nominal, tolerance, unit: "°" };
    expect(getStatus({ ...spec, samples: { 0: lower, 1: upper } }, 2)).toBe("OK");
    expect(getStatus({ ...spec, samples: { 0: below } }, 2)).toBe("NG");
    expect(getStatus({ ...spec, samples: { 1: above } }, 2)).toBe("NG");
  });

  test("requires separate rows for repeated occurrences", () => {
    expect(getStatus({ ...passing, quantity: 3, instancesExpanded: false }, 1)).toBe("OPEN");
    expect(getStatus({ ...passing, quantity: 3, instancesExpanded: true }, 1)).toBe("OK");
    expect(getStatus({ ...failing, quantity: 3, instancesExpanded: false }, 1)).toBe("NG");
  });
});

test("rolls up characteristics with failure taking precedence over incomplete samples", () => {
  expect(overallStatus([], 1)).toBe("OPEN");
  expect(overallStatus([passing], 1)).toBe("PASS");
  expect(overallStatus([passing, { ...base, samples: { 0: 25.05 } }], 1)).toBe("PASS");
  expect(overallStatus([passing, base], 1)).toBe("OPEN");
  expect(overallStatus([passing, base, failing], 1)).toBe("FAIL");
});

test("holds the drawing OPEN until all occurrences are present", () => {
  const first = { ...passing, id: "one", groupId: "synthetic-group", quantity: 2, instancesExpanded: true, occurrenceIndex: 1 };
  const second = { ...first, id: "two", occurrenceIndex: 2 };
  expect(overallStatus([first], 1)).toBe("OPEN");
  expect(overallStatus([first, { ...second, occurrenceIndex: 1 }], 1)).toBe("OPEN");
  expect(overallStatus([first, second], 1)).toBe("PASS");
  expect(overallStatus([{ ...passing, quantity: 0 }], 1)).toBe("OPEN");
});

test("keeps inconsistent occurrence groups OPEN and gives failures precedence", () => {
  const first = { ...passing, groupId: "synthetic-group", quantity: 2, instancesExpanded: true, occurrenceIndex: 1 };
  const second = { ...first, quantity: 1, instancesExpanded: false, occurrenceIndex: 2 };
  expect(overallStatus([first, second], 1)).toBe("OPEN");
  expect(overallStatus([first, { ...second, samples: failing.samples }], 1)).toBe("FAIL");
});

test("rolls up drawings with failure taking precedence over open drawings", () => {
  const passDrawing = { characteristics: [passing] };
  const failDrawing = { characteristics: [failing] };
  expect(overallProjectStatus(null, 1)).toBe("OPEN");
  expect(overallProjectStatus([], 1)).toBe("OPEN");
  expect(overallProjectStatus([passDrawing, passDrawing], 1)).toBe("PASS");
  expect(overallProjectStatus([passDrawing, {}], 1)).toBe("OPEN");
  expect(overallProjectStatus([passDrawing, {}, failDrawing], 1)).toBe("FAIL");
});
