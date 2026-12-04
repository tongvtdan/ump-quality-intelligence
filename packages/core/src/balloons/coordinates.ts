// Adapted from src/lib/utils.js and src/lib/exporters.js at e22fb30.
export interface Point {
  x: number;
  y: number;
}

export type OrthogonalRotation = 0 | 90 | 180 | 270;

export interface PdfPageCoordinates {
  width: number;
  height: number;
  originX?: number;
  originY?: number;
  rotation?: number;
}

interface BalloonCoordinates {
  isPlaced?: boolean;
  x?: number;
  y?: number;
  targetX?: number;
  targetY?: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function orthogonalRotation(degrees: number): OrthogonalRotation {
  if (degrees % 90 !== 0) throw new RangeError("Page rotation must be a multiple of 90 degrees.");
  return ((degrees % 360 + 360) % 360) as OrthogonalRotation;
}

/** Rotate a point in the normalized top-left view. Preserve full coordinate precision. */
export function rotateNormalizedPoint(point: Point, degrees = 90): Point {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new RangeError("Coordinates must be finite.");
  const x = clamp(point.x, 0, 1);
  const y = clamp(point.y, 0, 1);
  switch (orthogonalRotation(degrees)) {
    case 90: return { x: 1 - y, y: x };
    case 180: return { x: 1 - x, y: 1 - y };
    case 270: return { x: y, y: 1 - x };
    case 0: return { x, y };
  }
}

export function rotateCharacteristicCoordinates<T extends BalloonCoordinates>(rows: readonly T[], degrees = 90): T[] {
  const rotation = orthogonalRotation(degrees);
  return rows.map((row) => {
    if (row.isPlaced === false || row.x === undefined || row.y === undefined) return row;
    const point = rotateNormalizedPoint({ x: row.x, y: row.y }, rotation);
    if (row.targetX === undefined || row.targetY === undefined) return { ...row, ...point };
    const target = rotateNormalizedPoint({ x: row.targetX, y: row.targetY }, rotation);
    return { ...row, ...point, targetX: target.x, targetY: target.y };
  });
}

function validatePage(width: number, height: number, originX: number, originY: number): void {
  if (originX + width <= originX || originY + height <= originY ||
      ![width, height, originX, originY, originX + width, originY + height].every(Number.isFinite)) {
    throw new RangeError("PDF page bounds must be finite and have a positive width and height.");
  }
}

// The conversion between view axes and PDF axes is its own inverse for each rotation.
function swapPageAxes({ x, y }: Point, rotation: OrthogonalRotation): Point {
  switch (rotation) {
    case 0: return { x, y: 1 - y };
    case 90: return { x: y, y: x };
    case 180: return { x: 1 - x, y };
    case 270: return { x: 1 - y, y: 1 - x };
  }
}

/** Width, height, and origin describe the unrotated visible PDF CropBox in points. */
export function mapRelativeCoordinatesToPdf({ x, y, width, height, originX = 0, originY = 0, rotation = 0 }: Point & PdfPageCoordinates):
  Point & { rotation: OrthogonalRotation; textAngle: OrthogonalRotation } {
  validatePage(width, height, originX, originY);
  const angle = orthogonalRotation(rotation);
  const textAngle = orthogonalRotation(-angle);
  const pagePoint = swapPageAxes(rotateNormalizedPoint({ x, y }, 0), angle);
  return { x: originX + pagePoint.x * width, y: originY + pagePoint.y * height, rotation: angle, textAngle };
}

/** Convert an unrotated PDF point to the normalized, rotated top-left view. */
export function mapPdfCoordinatesToRelative({ x, y, width, height, originX = 0, originY = 0, rotation = 0 }: Point & PdfPageCoordinates): Point {
  validatePage(width, height, originX, originY);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError("Coordinates must be finite.");
  const pageX = clamp(x, originX, originX + width);
  const pageY = clamp(y, originY, originY + height);
  return swapPageAxes({ x: clamp((pageX - originX) / width, 0, 1), y: clamp((pageY - originY) / height, 0, 1) }, orthogonalRotation(rotation));
}
