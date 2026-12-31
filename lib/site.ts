// Configuration centralisée du site.
// Source unique de vérité pour le domaine et les numéros de contact.

export const SITE_URL = "https://yodikstore.com";

// Format affiché + format international pour les liens tel: et wa.me.
export const PHONE_COMMERCIAL = { label: "+221 78 012 84 86", tel: "+221780128486", country: "SN", role: "Commandes" } as const;
export const PHONE_SN = { label: "+221 78 968 96 98", tel: "+221789689698", country: "SN", role: "Service client" } as const;
export const PHONE_CA = { label: "+1 819 290 8365", tel: "+18192908365", country: "CA", role: "Canada" } as const;
export const PHONES = [PHONE_COMMERCIAL, PHONE_SN, PHONE_CA];

// Un seul numéro WhatsApp pour tout le site : celui des commandes.
export const WHATSAPP = PHONE_COMMERCIAL.tel.slice(1);

export function whatsappHref(message?: string): string {
  return `https://wa.me/${WHATSAPP}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
