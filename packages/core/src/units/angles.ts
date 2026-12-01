// Adapted from parseAngleToDecimal in src/lib/utils.js at e22fb30.
import { addDecimals, readDecimalToken, scaleDecimal, type Decimal } from "./decimal";

const component = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
const anglePattern = new RegExp(
  String.raw`^([+-]?)\s*(?:${component}\s*(?:°|deg)\s*)?(?:${component}\s*(?:'|min)\s*)?(?:${component}\s*(?:"|sec))?$`,
  "i",
);

export const ARCSECONDS_PER_DEGREE = 3600n;

export function parseAngleToArcseconds(text: string): Decimal | null {
  const match = anglePattern.exec(text.replace(/[′’]/g, "'").replace(/[″“”]|''/g, '"').replace(/,/g, "."));
  if (!match || (match[2] === undefined && match[3] === undefined && match[4] === undefined)) return null;

  const degrees = readDecimalToken(match[2] ?? "0");
  const minutes = readDecimalToken(match[3] ?? "0");
  const seconds = readDecimalToken(match[4] ?? "0");
  if (!degrees || !minutes || !seconds) return null;
  if ((Number(match[3]) >= 60 && match[2] !== undefined) ||
      (Number(match[4]) >= 60 && (match[2] !== undefined || match[3] !== undefined))) {
    return null;
  }

  const wholeSeconds = addDecimals(
    scaleDecimal(degrees, ARCSECONDS_PER_DEGREE),
    scaleDecimal(minutes, 60n),
  );
  const value = addDecimals(wholeSeconds, seconds);
  return match[1] === "-" ? scaleDecimal(value, -1n) : value;
}
