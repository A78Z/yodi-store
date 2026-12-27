// Envoie la demande au serveur SANS attendre la réponse : WhatsApp doit s'ouvrir
// tout de suite, même si l'enregistrement échoue. `keepalive` laisse la requête
// se terminer pendant que la page est quittée.
export function saveWhatsAppRequest(payload: unknown): void {
  try {
    const body = JSON.stringify(payload);
    if ("keepalive" in Request.prototype) {
      void fetch("/api/whatsapp-requests", {
        method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true,
      }).catch(() => {});
    } else {
      navigator.sendBeacon("/api/whatsapp-requests", new Blob([body], { type: "application/json" }));
    }
  } catch { /* La commande continue sur WhatsApp. */ }
}

// crypto.randomUUID n'existe pas sur les anciens téléphones.
export function newRequestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}
