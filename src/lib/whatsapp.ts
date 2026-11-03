import { siteConfig } from '@/config/site.config';

/** wa.me link that opens a chat with the shop, optionally with a pre-filled message. */
export function whatsappUrl(message?: string, phone: string = siteConfig.contact.whatsapp): string {
  const digits = phone.replace(/\D/g, '');
  return message
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${digits}`;
}
