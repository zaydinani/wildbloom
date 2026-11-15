/**
 * A phone number as WhatsApp expects it: digits with the country code.
 * "06 12 34 56 78" → "212612345678"; "+33 6…" and "0033 6…" keep their own code.
 */
export function internationalPhone(phone: string, callingCode: string): string {
  const digits = phone.replace(/\D/g, '');
  if (phone.trim().startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return callingCode + digits.slice(1);
  return digits;
}

/**
 * wa.me link that opens a chat with `phone` (international digits, e.g. the
 * shop's WhatsApp number from its settings), optionally with a pre-filled
 * message. Named arguments, because the phone and the message are both strings
 * and easy to swap by mistake.
 */
export function whatsappUrl({ phone, message }: { phone: string; message?: string }): string {
  const digits = phone.replace(/\D/g, '');
  return message
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${digits}`;
}
