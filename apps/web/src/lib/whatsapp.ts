/**
 * wa.me link that opens a chat with the shop (`phone`: its WhatsApp number from
 * the settings), optionally with a pre-filled message. Named arguments, because
 * the phone and the message are both strings and easy to swap by mistake.
 */
export function whatsappUrl({ phone, message }: { phone: string; message?: string }): string {
  const digits = phone.replace(/\D/g, '');
  return message
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${digits}`;
}
