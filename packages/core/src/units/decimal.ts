export interface Decimal {
  readonly coefficient: bigint;
  readonly places: number;
}

export const zeroDecimal: Decimal = { coefficient: 0n, places: 0 };

// The caller supplies a validated decimal token. Keep its digits until the
// final conversion so fractional angles and their limits round the same way.
export function readDecimalToken(text: string): Decimal | null {
  const number = Number(text);
  if (!Number.isFinite(number)) return null;
  if (number === 0) return zeroDecimal;
  const [mantissa, exponent = "0"] = text.toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  return {
    coefficient: BigInt(whole + fraction),
    places: fraction.length - Number(exponent),
  };
}

export function scaleDecimal(value: Decimal, factor: bigint): Decimal {
  return { coefficient: value.coefficient * factor, places: value.places };
}

export function addDecimals(left: Decimal, right: Decimal): Decimal {
  const places = Math.max(left.places, right.places);
  const a = left.coefficient * 10n ** BigInt(places - left.places);
  const b = right.coefficient * 10n ** BigInt(places - right.places);
  return { coefficient: a + b, places };
}

export function decimalToNumber(value: Decimal, divisor = 1n): number {
  if (divisor === 1n) return Number(`${value.coefficient}e${-value.places}`);
  // Divide before converting to Number so a fractional arcsecond does not
  // round twice. The extra digits exceed Number precision for degree conversion.
  const extraPlaces = 40;
  const quotient = value.coefficient * 10n ** BigInt(extraPlaces) / divisor;
  return Number(`${quotient}e${-value.places - extraPlaces}`);
}
