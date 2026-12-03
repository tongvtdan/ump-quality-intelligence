// Adapted from scripts/verify-batch-samples.mjs at e22fb30 with synthetic QIA boundary cases.
import { describe, expect, test } from "vitest";
import { computeAutoFillSampleUpdates, computePastedSampleUpdates, getStatus, overallStatus, parseClipboardGrid } from "../src";
import type { InspectionCharacteristic, SampleUpdates } from "../src";

const rows: readonly InspectionCharacteristic[] = [
  { id: "a", nominal: "10.00", tolerance: "±0.1", samples: {} },
  { id: "b", nominal: "20.00", tolerance: "±0.1", samples: {} },
  { id: "c", type: "visual", nominal: "Synthetic check", samples: {} },
  { id: "d", nominal: "40.00", tolerance: "±0.2", samples: {} },
];

function apply(updates: SampleUpdates, characteristics = rows): InspectionCharacteristic[] {
  return characteristics.map((row) => ({ ...row, samples: { ...row.samples, ...updates[row.id ?? ""] } }));
}

describe("clipboard grid", () => {
  test.each([null, undefined, "", " \r\n\t "])("returns an empty grid for %j", (input) => {
    expect(parseClipboardGrid(input)).toEqual([]);
  });

  test.each([
    ["10.05", [["10.05"]]],
    ["10.01\t10.02\t10.03\t10.04\t10.05", [["10.01", "10.02", "10.03", "10.04", "10.05"]]],
    ["10.01\r\n20.02\r\n30.03\r\n", [["10.01"], ["20.02"], ["30.03"]]],
    ["10.01\t10.02\r\n20.01\t20.02\r\n", [["10.01", "10.02"], ["20.01", "20.02"]]],
    ["10.01, 10.02, 10.03\n20.01, 20.02, 20.03", [["10.01", "10.02", "10.03"], ["20.01", "20.02", "20.03"]]],
    ['"10.01", "20.02", "45° 30\'"', [["10.01", "20.02", "45° 30'"]]],
    ['"10,05","45° 30\' 8.21"""', [["10,05", '45° 30\' 8.21"']]],
    ['\t"10,02"\n"20,01"\t20,02', [["", "10,02"], ["20,01", "20,02"]]],
    ['"line\nbreak",10.00\n20.00,20.01', [["line\nbreak", "10.00"], ["20.00", "20.01"]]],
    ["\n\t10,02\t\n\t\t\n20,01\t20,02\t\n", [[""], ["", "10,02", ""], ["", "", ""], ["20,01", "20,02", ""]]],
    ['"malformed,10.01\n20.01,20.02', [['"malformed,10.01'], ["20.01", "20.02"]]],
  ] as const)("parses %j without moving cells", (input, expected) => {
    expect(parseClipboardGrid(input)).toEqual(expected);
  });

  test("keeps unit-marked decimal commas in one cell unless CSV is explicit", () => {
    expect(parseClipboardGrid("25,05 mm\n25,06 mm")).toEqual([["25,05 mm"], ["25,06 mm"]]);
    expect(parseClipboardGrid("25,05 mm", ",")).toEqual([["25", "05 mm"]]);
    expect(parseClipboardGrid("25,05", "")).toEqual([["25,05"]]);
  });

  test.each(['"bad""\t20.05', '"bad"",20.05'])("does not split an unclosed field at an escaped quote in %j", (text) => {
    expect(parseClipboardGrid(text)).toEqual([[text]]);
    expect(computePastedSampleUpdates(rows, "b", 0, 2, parseClipboardGrid(text))).toEqual({
      updates: {}, invalidCells: [{ characteristicId: "b", sampleIndex: 0, value: text }],
    });
  });
});

describe("pasted sample updates", () => {
  test.each([
    ['20.04\t"bad"x\t20.05', '"bad"x'],
    ['20.04,"bad"x,20.05', '"bad"x'],
    ['20.04,"bad\tinside"x,20.05', '"bad\tinside"x'],
  ])("keeps later valid cells after malformed quoted text in %j", (text, invalid) => {
    expect(computePastedSampleUpdates(rows, "b", 0, 3, parseClipboardGrid(text))).toEqual({
      updates: { b: { 0: "20.04", 2: "20.05" } },
      invalidCells: [{ characteristicId: "b", sampleIndex: 1, value: invalid }],
    });
  });

  test("keeps valid marked comma-decimal values aligned around a malformed row", () => {
    const metricRows = rows.slice(0, 2).concat(rows[3]).map((row) => ({ ...row, unit: "MM" }));
    const grid = parseClipboardGrid("10,04 mm\nmalformed text,still malformed\n40,05 mm");
    expect(computePastedSampleUpdates(metricRows, "a", 0, 2, grid)).toEqual({
      updates: { a: { 0: "10,04 mm" }, d: { 0: "40,05 mm" } },
      invalidCells: [{ characteristicId: "b", sampleIndex: 0, value: "malformed text,still malformed" }],
    });
  });

  test("places a 2D grid and clips to the displayed rows and sample slots", () => {
    expect(computePastedSampleUpdates(rows, "a", 0, 5, [["10.01", "10.02"], ["20.01", "20.02"]])).toEqual({
      updates: { a: { 0: "10.01", 1: "10.02" }, b: { 0: "20.01", 1: "20.02" } }, invalidCells: [],
    });
    expect(computePastedSampleUpdates(rows, "c", 2, 3, [["ng", "OK"], ["40.05", "40.06"], ["99"]])).toEqual({
      updates: { c: { 2: "NG" }, d: { 2: "40.05" } }, invalidCells: [],
    });
  });

  test("reports bad readings, preserves blanks and applies valid cells at their coordinates", () => {
    const originals = [{ ...rows[0], samples: { 0: "10.04", 1: "10.05", 4: "10.06" } }, ...rows.slice(1)];
    const result = computePastedSampleUpdates(originals, "a", 0, 5, [[" ", "oops", "10.50"], ["20.01", "20.02"], ["bad", " ok "]]);
    expect(result).toEqual({
      updates: { a: { 2: "10.50" }, b: { 0: "20.01", 1: "20.02" }, c: { 1: "OK" } },
      invalidCells: [{ characteristicId: "a", sampleIndex: 1, value: "oops" }, { characteristicId: "c", sampleIndex: 0, value: "bad" }],
    });
    const updated = apply(result.updates, originals);
    expect(updated[0].samples).toEqual({ 0: "10.04", 1: "10.05", 2: "10.50", 4: "10.06" });
    expect(originals[0].samples).toEqual({ 0: "10.04", 1: "10.05", 4: "10.06" });
    expect(overallStatus(updated, 5)).toBe("FAIL");
  });

  test("validates metric, angular, and inferred primary units through QIA measurement rules", () => {
    const specs: InspectionCharacteristic[] = [
      { id: "metric", nominal: "25", tolerance: "±0.1", unit: "MM" },
      { id: "angle", nominal: "45°", tolerance: "±1°", unit: "°" },
      { id: "dual", nominal: "25.4", tolerance: "±0.1", dual: { nominal: "1.000 in", tolerance: "±0.004" } },
    ];
    const result = computePastedSampleUpdates(specs, "metric", 0, 2, [["25 in", "25,05 mm"], ["45° 30'", "45 mm"], ["25.4 mm", "25.4 in"]]);
    expect(result).toEqual({
      updates: { metric: { 1: "25,05 mm" }, angle: { 0: "45° 30'" }, dual: { 0: "25.4 mm" } },
      invalidCells: [
        { characteristicId: "metric", sampleIndex: 0, value: "25 in" },
        { characteristicId: "angle", sampleIndex: 1, value: "45 mm" },
        { characteristicId: "dual", sampleIndex: 1, value: "25.4 in" },
      ],
    });
  });

  test.each([["missing", 0, 3], ["a", -1, 3], ["a", 0.5, 3], ["a", 0, 0], ["a", 0, Infinity]] as const)(
    "does not move a paste from invalid anchor %s, %s with %s slots",
    (id, start, count) => expect(computePastedSampleUpdates(rows, id, start, count, [["10"]])).toEqual({ updates: {}, invalidCells: [] }),
  );

  test("skips rows without a unique identity and supports prototype-like IDs", () => {
    const targets = [rows[0], { ...rows[1], id: undefined }, rows[2], rows[2], { ...rows[3], id: "__proto__" }];
    const result = computePastedSampleUpdates(targets, "a", 0, 1, [["10"], ["20"], ["OK"], ["OK"], ["40"]]);
    expect(result.updates).toEqual({ a: { 0: "10" }, ["__proto__"]: { 0: "40" } });
    expect(Object.hasOwn(result.updates, "__proto__")).toBe(true);
    expect(computePastedSampleUpdates(targets, "c", 0, 1, [["OK"]]).updates).toEqual({});
  });
});

describe("automatic sample updates", () => {
  test("rejects an oversized autofill before generating an unbounded patch", () => {
    expect(() => computeAutoFillSampleUpdates(rows, 25_001)).toThrow(RangeError);
  });

  test("fills nominal, visual-only and selected-row targets", () => {
    const filled = computeAutoFillSampleUpdates(rows, 2);
    expect(filled).toEqual({ a: { 0: "10.00", 1: "10.00" }, b: { 0: "20.00", 1: "20.00" }, c: { 0: "OK", 1: "OK" }, d: { 0: "40.00", 1: "40.00" } });
    expect(computeAutoFillSampleUpdates(rows, 2, null, "visuals-ok")).toEqual({ c: { 0: "OK", 1: "OK" } });
    expect(computeAutoFillSampleUpdates(rows, 2, "a")).toEqual({ a: { 0: "10.00", 1: "10.00" } });
    expect(computeAutoFillSampleUpdates(rows, 2, "missing")).toEqual({});
    expect(overallStatus(rows, 2)).toBe("OPEN");
    const updated = apply(filled);
    expect(updated.map((row) => getStatus(row, 2))).toEqual(["OK", "OK", "OK", "OK"]);
    expect(overallStatus(updated, 2)).toBe("PASS");
    expect(overallStatus(apply(computePastedSampleUpdates(updated, "a", 1, 2, [["10.50"]]).updates, updated), 2)).toBe("FAIL");
  });

  test("preserves explicit samples including zero and NG unless overwrite is requested", () => {
    const measured: InspectionCharacteristic[] = [
      { ...rows[0], samples: { 0: 0, 1: "  ", 2: null, 3: "10.07", 4: "unreadable" } },
      { ...rows[2], samples: { 0: "NG", 2: "" } },
    ];
    expect(computeAutoFillSampleUpdates(measured, 5)).toEqual({ a: { 1: "10.00", 2: "10.00" }, c: { 1: "OK", 2: "OK", 3: "OK", 4: "OK" } });
    expect(computeAutoFillSampleUpdates(measured, 2, null, "nominal", true)).toEqual({ a: { 0: "10.00", 1: "10.00" }, c: { 0: "OK", 1: "OK" } });
    expect(measured[0].samples?.[0]).toBe(0);
    expect(measured[1].samples?.[0]).toBe("NG");
  });

  test("skips malformed nominals, strips a nominal bound marker and rejects invalid counts", () => {
    const specs = [{ id: "bad", nominal: "garbled" }, { id: "bound", nominal: "10 MAX", unit: "MM" }];
    expect(computeAutoFillSampleUpdates(specs, 1)).toEqual({ bound: { 0: "10" } });
    expect(computeAutoFillSampleUpdates(specs, 0)).toEqual({});
    expect(computeAutoFillSampleUpdates(specs, 1.25)).toEqual({});
    expect(computeAutoFillSampleUpdates(specs, Infinity)).toEqual({});
  });
});
