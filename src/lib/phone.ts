/**
 * Indian mobile numbers: 10 digits starting with 6–9. People type them in many
 * shapes (+91 98765 43210, 098765-43210, 9876543210), so normalise first.
 */
export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local = digits;
  if (digits.length === 12 && digits.startsWith("91")) local = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) local = digits.slice(1);
  return /^[6-9]\d{9}$/.test(local) ? local : null;
}

/** Digits a user typed into a search box, normalised the same way (may be partial). */
export function phoneSearchDigits(input: string): string | null {
  const trimmed = input.trim();
  if (!/^[+\d\s()-]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.length >= 3 ? digits : null;
}
