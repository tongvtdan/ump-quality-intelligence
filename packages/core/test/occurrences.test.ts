// Includes synthetic capture and rollup cases from scripts/verify-repeated-dimensions.mjs at e22fb30.
import { expect, test } from "vitest";
import { expandOccurrences, getStatus, missingOccurrences, overallProjectStatus, overallStatus, parseDimension } from "../src";

const callout = parseDimension("3X Ø10 ±0.1", "MM");
if (!callout.ok) throw new Error(callout.reason);
const source = { ...callout.dimension, id: "synthetic-five" };

test.each([
  ["2x10.0", 2, "10.0", ""],
  ["4× R25", 4, "25", ""],
  ["12X Ø.125 +.005/-.002", 12, "0.125", "+0.005/-0.002"],
])("expands the captured quantity and specification from %s", (text, quantity, nominal, tolerance) => {
  const result = parseDimension(text);
  if (!result.ok) throw new Error(result.reason);
  expect(result.dimension).toMatchObject({ nominal, tolerance, quantity });

  const rows = expandOccurrences({ ...result.dimension, id: source.id }, 5);
  expect(rows?.map(({ balloonNo }) => balloonNo)).toEqual(
    Array.from({ length: quantity }, (_, index) => `5.${index + 1}`),
  );
});

test.each(["M10x1.5", "2x10x20", "2X M10x1.5", "3X 10 + 2x5", "2X M10", "3X Ø10 H7"])(
  "rejects unsupported compound callout %s before expansion",
  (text) => expect(parseDimension(text)).toMatchObject({ ok: false }),
);

test("expands a parsed three-place callout into three linked, unmeasured rows", () => {
  const rows = expandOccurrences(source, 5);
  expect(rows?.map(({ balloonNo }) => balloonNo)).toEqual(["5.1", "5.2", "5.3"]);
  if (!rows) throw new Error("Expected an occurrence group");
  expect(rows.map(({ occurrenceIndex }) => occurrenceIndex)).toEqual([1, 2, 3]);
  expect(new Set(rows.map(({ id }) => id)).size).toBe(3);
  for (const row of rows) {
    expect(row).toMatchObject({
      groupId: source.id, quantity: 3, instancesExpanded: true,
      nominal: "10", tolerance: "±0.1", unit: "MM", samples: {},
    });
    expect(getStatus(row, 1)).toBe("OPEN");
  }
  expect(rows[0].samples).not.toBe(rows[1].samples);
  expect(expandOccurrences(source, 5)).toEqual(rows);
  expect(missingOccurrences(rows)).toBe(false);
  expect(overallStatus(rows, 1)).toBe("OPEN");

  const measured = rows.map((row) => ({ ...row, samples: { 0: "10.1 mm" } }));
  expect(overallStatus([...measured.slice(0, 2), rows[2]], 1)).toBe("OPEN");
  expect(getStatus(measured[0], 5)).toBe("OPEN");
  expect(overallStatus(measured, 1)).toBe("PASS");
  expect(overallStatus(measured.map(({ id: _id, ...row }) => row), 1)).toBe("PASS");
  expect(overallProjectStatus([{ characteristics: measured }], 1)).toBe("PASS");
  expect(overallStatus([...measured.slice(0, 2), { ...measured[2], samples: { 0: "10.11 mm" } }], 1)).toBe("FAIL");
});

test("keeps malformed or incomplete occurrence groups OPEN", () => {
  const rows = expandOccurrences(source, 5);
  if (!rows) throw new Error("Expected an occurrence group");
  const [first, second, third] = rows.map((row) => ({ ...row, samples: { 0: "10 mm" } }));
  const conflicts = [
    [first, second],
    [first, second, { ...third, occurrenceIndex: 2 }],
    [first, second, { ...third, occurrenceIndex: 4 }],
    [first, second, { ...third, id: second.id }],
    [first, second, { ...third, groupId: "other" }],
    [first, second, { ...third, quantity: 1 }],
    [first, second, { ...third, instancesExpanded: false }],
    [first, second, third, third],
  ];
  for (const group of conflicts) {
    expect(overallStatus(group, 1)).toBe("OPEN");
    expect(overallProjectStatus([{ characteristics: group }], 1)).toBe("OPEN");
  }
});

test.each([1, undefined])("treats expanded metadata with quantity %s as incomplete", (quantity) => {
  const row = { ...source, quantity, groupId: "orphan", occurrenceIndex: 2, instancesExpanded: true, samples: { 0: "10 mm" } };
  expect(overallStatus([row], 1)).toBe("OPEN");
});

test.each([undefined, 0, 1, -1, 1.5, NaN, Infinity, 1001])("rejects a repeat quantity of %s", (quantity) => {
  expect(expandOccurrences({ ...source, quantity }, 5)).toBeNull();
});

test.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects a base balloon number of %s", (index) => {
  expect(expandOccurrences(source, index)).toBeNull();
});

test("handles the parser's maximum repeat quantity", () => {
  const result = parseDimension("1000X Ø10");
  if (!result.ok) throw new Error(result.reason);
  const rows = expandOccurrences({ ...result.dimension, id: source.id }, 5);
  expect(rows).toHaveLength(1000);
  expect(rows?.at(-1)?.balloonNo).toBe("5.1000");
  expect(rows && missingOccurrences(rows)).toBe(false);
});

test.each([0, 1.5, 1001, 1_000_001, Number.MAX_SAFE_INTEGER])("holds persisted repeat quantity %s OPEN", (quantity) => {
  expect(parseDimension(`${quantity}X Ø10`)).toEqual({ ok: false, reason: "invalid-quantity" });
  for (const instancesExpanded of [false, true]) {
    const row = { ...source, quantity, instancesExpanded, samples: { 0: "10 mm" } };
    expect(missingOccurrences([row])).toBe(true);
    expect(overallStatus([row], 1)).toBe("OPEN");
  }
});

test("requires a group identity and refuses to reassign existing measurements", () => {
  const measured = { ...source, samples: { 0: 0 } };
  expect(expandOccurrences({ ...source, id: " " }, 5)).toBeNull();
  expect(expandOccurrences(measured, 5)).toBeNull();
  expect(measured.samples).toEqual({ 0: 0 });
  const rows = expandOccurrences({ ...source, groupId: "existing-group", samples: { 0: " ", 1: null } }, 5);
  expect(rows?.map(({ groupId }) => groupId)).toEqual(["existing-group", "existing-group", "existing-group"]);
  if (!rows) throw new Error("Expected an occurrence group");
  expect(expandOccurrences(rows[0], 5)).toBeNull();
});
