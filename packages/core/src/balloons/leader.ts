// Adapted from src/lib/utils.js, src/lib/constants.js, and src/lib/exporters.js at e22fb30.
import { clamp, rotateNormalizedPoint, type Point } from "./coordinates";

const offsetX = 0.0375;
const offsetY = 0.0275;
const margin = 0.025;

export function getDefaultBalloonPosition(target: Point, leaderScale = 1): Point {
  if (!Number.isFinite(leaderScale) || leaderScale < 0) throw new RangeError("Leader scale must be finite and nonnegative.");
  const { x, y } = rotateNormalizedPoint(target, 0);
  return {
    x: clamp(x + offsetX * leaderScale * (x > 1 - margin - offsetX ? -1 : 1), margin, 1 - margin),
    y: clamp(y + offsetY * leaderScale * (y < margin + offsetY ? 1 : -1), margin, 1 - margin),
  };
}

interface LeaderInput extends Point {
  targetX: number;
  targetY: number;
  radius?: number;
  arrowLength?: number;
  arrowWidth?: number;
}

function leader({ x, y, targetX, targetY }: LeaderInput, radius: number, length: number, width: number, clearance: number) {
  if (![x, y, targetX, targetY, radius, length, width].every(Number.isFinite) || Math.min(radius, length, width) < 0) {
    throw new RangeError("Leader points must be finite and dimensions must be finite and nonnegative.");
  }
  const dx = targetX - x;
  const dy = targetY - y;
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance)) throw new RangeError("Leader distance must be finite.");
  if (distance < radius + length + clearance) return null;

  const ux = dx / distance;
  const uy = dy / distance;
  const base = { x: targetX - ux * length, y: targetY - uy * length };
  const start = { x: x + ux * radius, y: y + uy * radius };
  const left = { x: base.x - uy * width, y: base.y + ux * width };
  const right = { x: base.x + uy * width, y: base.y - ux * width };
  if (![start, base, left, right].every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) {
    throw new RangeError("Calculated leader coordinates must be finite.");
  }
  return {
    startX: start.x, startY: start.y, endX: base.x, endY: base.y,
    arrow: { tip: { x: targetX, y: targetY }, base, left, right },
  };
}

export function getLeaderLine(input: LeaderInput) {
  const geometry = leader(input, input.radius ?? 13, input.arrowLength ?? 7, input.arrowWidth ?? 2.8, 1);
  return geometry ?? { startX: input.x, startY: input.y, endX: input.targetX, endY: input.targetY, arrow: null };
}

export function getLeaderGeometry(input: LeaderInput & { radius: number }) {
  if (input.radius < 0) throw new RangeError("Leader radius must be nonnegative.");
  return leader(input, input.radius + 1.5, input.arrowLength ?? 5.5, input.arrowWidth ?? 2.2, 0);
}
