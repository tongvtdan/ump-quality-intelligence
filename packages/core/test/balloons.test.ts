// Includes synthetic geometry cases from scripts/verify-drawing-rotation.mjs at e22fb30.
import { expect, test } from "vitest";
import {
  getDefaultBalloonPosition, getLeaderGeometry, getLeaderLine, mapPdfCoordinatesToRelative,
  mapRelativeCoordinatesToPdf, rotateCharacteristicCoordinates, rotateNormalizedPoint,
} from "../src";

test.each([[0, 0.2, 0.3], [90, 0.7, 0.2], [180, 0.8, 0.7], [270, 0.3, 0.8], [360, 0.2, 0.3], [-90, 0.3, 0.8]])(
  "rotates a normalized point clockwise by %d°", (rotation, x, y) => {
    expect(rotateNormalizedPoint({ x: 0.2, y: 0.3 }, rotation)).toEqual({ x, y });
  },
);

test("rotates a placed balloon and its leader together while preserving row identity", () => {
  const placed = { id: "synthetic-a", x: 0.25, y: 0.4, targetX: 0.3, targetY: 0.45, nominal: "25.0" };
  const unplaced = { id: "synthetic-b", isPlaced: false, x: 0.2, y: 0.3 };
  const rows = [placed, unplaced];
  const [rotated, untouched] = rotateCharacteristicCoordinates(rows, 90);
  expect(rotated).toMatchObject({ x: 0.6, y: 0.25, targetX: 0.55, targetY: 0.3, nominal: "25.0" });
  expect(untouched).toBe(unplaced);
  expect(placed).toMatchObject({ x: 0.25, y: 0.4, targetX: 0.3, targetY: 0.45 });
  let cycled = rotateCharacteristicCoordinates(rows, 0);
  for (let step = 0; step < 4; step += 1) cycled = rotateCharacteristicCoordinates(cycled, 90);
  for (const key of ["x", "y", "targetX", "targetY"] as const) {
    expect(Math.abs(cycled[0][key]! - placed[key])).toBeLessThan(1e-12);
  }
});

test.each([
  [0, { x: 20, y: 150 }], [90, { x: 40, y: 30 }], [180, { x: 100, y: 70 }], [270, { x: 80, y: 190 }],
] as const)("uses the PDF bottom-left and CropBox origin at %d°", (rotation, point) => {
  const page = { width: 100, height: 200, originX: 10, originY: 10, rotation };
  const mapped = mapRelativeCoordinatesToPdf({ ...page, x: 0.1, y: 0.3 });
  expect(mapped).toMatchObject({ rotation, textAngle: (360 - rotation) % 360 });
  expect(Math.abs(mapped.x - point.x)).toBeLessThan(1e-9);
  expect(Math.abs(mapped.y - point.y)).toBeLessThan(1e-9);
  const offsetFree = mapRelativeCoordinatesToPdf({ width: 100, height: 200, rotation, x: 0.1, y: 0.3 });
  expect(Math.abs(offsetFree.x - (point.x - 10))).toBeLessThan(1e-9);
  expect(Math.abs(offsetFree.y - (point.y - 10))).toBeLessThan(1e-9);
});

test("keeps the same PDF point and round-trips precise fractions at every rotation", () => {
  const fractions = [0, 0.123456789123, 0.5, 0.876543210987, 1];
  for (const [width, height] of [[612, 792], [842, 595], [2048, 3072]]) {
    for (const rotation of [0, 90, 180, 270]) for (const x of fractions) for (const y of fractions) {
      const view = rotateNormalizedPoint({ x, y }, rotation);
      const page = { width, height, rotation, originX: -25, originY: 7 };
      const actual = mapRelativeCoordinatesToPdf({ ...page, ...view });
      expect(Math.abs(actual.x - (page.originX + x * width))).toBeLessThan(1e-9);
      expect(Math.abs(actual.y - (page.originY + (1 - y) * height))).toBeLessThan(1e-9);
      const roundTrip = mapPdfCoordinatesToRelative({ ...page, x: actual.x, y: actual.y });
      expect(Math.abs(roundTrip.x - view.x)).toBeLessThan(1e-12);
      expect(Math.abs(roundTrip.y - view.y)).toBeLessThan(1e-12);
    }
  }
});

test.each([[90, 1e-9, 0.25], [180, 0.25, 1e-9]])("preserves a small PDF offset at %d°", (rotation, x, y) => {
  const page = { width: 100, height: 1e9, rotation };
  const actual = mapRelativeCoordinatesToPdf({ ...page, x, y });
  expect(Math.abs(actual.y - 1)).toBeLessThan(1e-9);
  const restored = mapPdfCoordinatesToRelative({ ...page, x: actual.x, y: 1 });
  expect(rotation === 90 ? restored.x : restored.y).toBe(1e-9);
});

test("clamps finite off-page inputs and rejects invalid geometry", () => {
  expect(rotateNormalizedPoint({ x: -0.2, y: 1.2 }, 90)).toEqual({ x: 0, y: 0 });
  expect(mapRelativeCoordinatesToPdf({ x: 2, y: -1, width: 100, height: 200 })).toMatchObject({ x: 100, y: 200 });
  expect(mapPdfCoordinatesToRelative({ x: -2, y: 210, width: 100, height: 200 })).toEqual({ x: 0, y: 0 });
  expect(mapPdfCoordinatesToRelative({ x: 1, y: 1, width: 0.2, height: 0.2, originX: 0.1, originY: 0.1 })).toEqual({ x: 1, y: 0 });
  expect(() => rotateNormalizedPoint({ x: NaN, y: 0 }, 90)).toThrow(RangeError);
  expect(() => rotateNormalizedPoint({ x: 0, y: 0 }, 45)).toThrow(RangeError);
  expect(() => rotateNormalizedPoint({ x: 0, y: 0 }, 359.99999999999994)).toThrow(RangeError);
  expect(() => mapRelativeCoordinatesToPdf({ x: 0, y: 0, width: 0, height: 100 })).toThrow(RangeError);
  expect(() => mapRelativeCoordinatesToPdf({ x: 0.5, y: 0.5, width: 1, height: 100, originX: 1e16 })).toThrow(RangeError);
  expect(() => getLeaderGeometry({ x: 1e308, y: 1e308, targetX: 1.1e308, targetY: 1e308, radius: 0, arrowWidth: 1e308 })).toThrow(RangeError);
});

test("places a nearby balloon inside the page and computes leaders in consistent units", () => {
  const atEdge = getDefaultBalloonPosition({ x: 0.98, y: 0.02 });
  expect(atEdge.x).toBeLessThan(0.98);
  expect(atEdge.y).toBeGreaterThan(0.02);
  const points = { x: 0, y: 0, targetX: 30, targetY: 0, radius: 10 };
  expect(getLeaderLine(points)).toMatchObject({ startX: 10, endX: 23, arrow: { tip: { x: 30, y: 0 } } });
  expect(getLeaderGeometry(points)).toMatchObject({ startX: 11.5, endX: 24.5, arrow: { tip: { x: 30, y: 0 } } });
  expect(getLeaderGeometry({ ...points, targetX: 3 })).toBeNull();
  expect(getLeaderLine({ ...points, targetX: 3 })).toMatchObject({ startX: 0, endX: 3, arrow: null });
});
