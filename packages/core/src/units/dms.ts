// Adapted from formatDecimalToDms in src/lib/utils.js at e22fb30.
// Input must be a finite number or a complete numeric string. Anything else,
// including blank text, hex, booleans, and arrays, formats as empty text.
import { readStrictNumber } from "./number";

// Format decimal degrees as degrees-minutes(-seconds). Rounding carries into the
// next unit, so 44.99999 formats as 45° and never as 44° 60'.
export function formatDecimalToDms(decimalDegrees: number | string | null | undefined, includeSeconds = false): string {
  const value = readStrictNumber(decimalDegrees);
  if (value === null) return "";

  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  let degrees = Math.floor(abs);
  const remainderMinutes = (abs - degrees) * 60;

  if (!includeSeconds) {
    const minutes = Math.round(remainderMinutes);
    if (minutes === 60) return `${sign}${degrees + 1}°`;
    return minutes === 0 ? `${sign}${degrees}°` : `${sign}${degrees}° ${minutes}'`;
  }

  let minutes = Math.floor(remainderMinutes);
  let seconds = Math.round((remainderMinutes - minutes) * 60);
  if (seconds === 60) {
    seconds = 0;
    minutes += 1;
  }
  if (minutes === 60) {
    minutes = 0;
    degrees += 1;
  }

  const parts = [`${sign}${degrees}°`];
  if (minutes > 0 || seconds > 0) parts.push(`${minutes}'`);
  if (seconds > 0) parts.push(`${seconds}"`);
  return parts.join(" ");
}
