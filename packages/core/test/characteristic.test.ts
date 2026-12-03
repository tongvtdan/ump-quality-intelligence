import { expect, test } from "vitest";
import { CHARACTERISTIC_SCHEMA_VERSION, computePastedSampleUpdates, createCharacteristic, expandOccurrences, getStatus, parseDimension, rotateCharacteristicCoordinates } from "../src";

test("creates a versioned characteristic with independent samples and normalized geometry", () => {
  const seed = { id: "synthetic-one", balloonNo: 1, x: 1.1, targetY: -0.5, samples: { 0: "25.4" } };
  const row = createCharacteristic(seed, "inch");
  expect(row).toMatchObject({ schemaVersion: CHARACTERISTIC_SCHEMA_VERSION, balloonNo: "1", page: 1, groupId: seed.id, x: 1, y: 0.5, targetX: 1, targetY: 0, unit: "IN" });
  expect(row.samples).not.toBe(seed.samples);
  expect(createCharacteristic({ id: "synthetic-note", balloonNo: 2, type: "note", unit: "MM" })).toMatchObject({ method: "VS", unit: "" });
  expect(() => createCharacteristic({ id: "", balloonNo: 0 })).toThrow(RangeError);
});

test("uses the same model for capture, occurrences, paste, and verdicts", () => {
  const parsed = parseDimension("2X 25.4 mm ±0.1");
  if (!parsed.ok) throw new Error(parsed.reason);
  const characteristic = createCharacteristic({ ...parsed.dimension, id: "synthetic-repeat", balloonNo: 1, x: 0.25, y: 0.4 });
  const occurrences = expandOccurrences(characteristic, 1);
  if (!occurrences) throw new Error("Expected two occurrences");
  const rotated = rotateCharacteristicCoordinates(occurrences, 90);
  expect(rotated[0]).toMatchObject({ schemaVersion: CHARACTERISTIC_SCHEMA_VERSION, page: 1, x: 0.6, y: 0.25 });
  const pasted = computePastedSampleUpdates(rotated, rotated[0].id, 0, 1, [["25.5 mm"], ["25.51 mm"]]);
  const verdicts = rotated.map((row) => getStatus({ ...row, samples: pasted.updates[row.id] }, 1));
  expect(verdicts).toEqual(["OK", "NG"]);
  expect(pasted.invalidCells).toEqual([]);
});
