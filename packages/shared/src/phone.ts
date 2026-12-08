/**
 * Normalises a phone number to E.164. Kenyan local formats (07xx, 01xx, 2547xx) are expanded;
 * other international numbers are accepted if they already start with "+".
 * Returns null when the input cannot be a phone number.
 */
export function normalisePhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-().]/g, '');
  if (/^0[17]\d{8}$/.test(cleaned)) return `+254${cleaned.slice(1)}`;
  if (/^254[17]\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^\+254[17]\d{8}$/.test(cleaned)) return cleaned;
  if (/^\+(?!254)[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
  return null;
}

/** "+254712345678" -> "254712345678", the form wa.me expects. */
export function toWhatsappNumber(e164: string): string {
  return e164.replace(/^\+/, '');
}
