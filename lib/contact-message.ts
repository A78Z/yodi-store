import { whatsappHref } from "./site.ts";

// Le formulaire de contact n'envoie rien au serveur : il prépare un message WhatsApp.
export const MESSAGE_MAX = 800;
export const NAME_MAX = 80;

export function contactHref(name: string, message: string): string | null {
  const text = message.trim().slice(0, MESSAGE_MAX);
  if (text.length < 3) return null;
  const from = name.trim().slice(0, NAME_MAX);
  return whatsappHref(["Bonjour Yodi-K,", "", text, ...(from ? ["", from] : [])].join("\n"));
}
