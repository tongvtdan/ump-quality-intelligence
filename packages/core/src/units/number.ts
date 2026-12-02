// Internal strict number reader shared by the unit helpers. It accepts the same
// decimal tokens as the inspection limits parser (comma decimals, a trailing
// point, and exponents) and rejects everything else, so "12abc" and "0x10"
// are unreadable and never silently read as a number.
const token = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i;

export function readStrictNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!token.test(text)) return null;
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) ? number : null;
}
