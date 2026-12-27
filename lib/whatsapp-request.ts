// Demande WhatsApp enregistrée pour l'admin. Ce n'est PAS une vente :
// elle vit dans sa propre collection, jamais dans `orders`.
import { DELIVERY_COUNTRIES, normalizeOrderPhone, type DeliveryCountry, type PhoneCountry } from "./whatsapp-order.ts";
import { discountedPrice } from "./pricing.ts";

export const WHATSAPP_REQUEST_STATUS = "whatsapp_a_confirmer";
export const WHATSAPP_REQUEST_STATUS_LABEL = "WhatsApp, à confirmer";
export const MAX_REQUEST_BYTES = 20_000;

const REQUEST_ID = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/;
const PRODUCT_ID = /^[a-f\d]{24}$/;

export type WhatsAppRequestInput = {
  requestId: string;
  items: { id: string; quantity: number }[];
  currency: "XOF" | "USD";
  phone: string;
  address: string;
  deliveryCountry: DeliveryCountry;
  customerName: string;
  note: string;
};

const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

// Rien de ce que le navigateur envoie n'est cru sur parole : types, tailles et formats sont vérifiés.
export function parseWhatsAppRequest(body: unknown): WhatsAppRequestInput | null {
  if (!body || typeof body !== "object") return null;
  const data = body as Record<string, unknown>;
  const requestId = text(data.requestId, 36);
  if (!REQUEST_ID.test(requestId) || !Array.isArray(data.items) || !data.items.length || data.items.length > 100) return null;
  const quantities = new Map<string, number>();
  for (const item of data.items as unknown[]) {
    const { id, quantity } = (item ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || !PRODUCT_ID.test(id) || !Number.isSafeInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 9999) return null;
    quantities.set(id, (quantities.get(id) ?? 0) + (quantity as number));
  }
  if (data.phoneCountry !== "SN" && data.phoneCountry !== "CA") return null;
  const phone = normalizeOrderPhone(text(data.phone, 25), data.phoneCountry as PhoneCountry);
  const address = text(data.address, 240);
  const deliveryCountry = data.deliveryCountry as DeliveryCountry;
  if (!phone || address.length < 3 || !DELIVERY_COUNTRIES.includes(deliveryCountry)) return null;
  return {
    requestId, phone, address, deliveryCountry,
    items: [...quantities].map(([id, quantity]) => ({ id, quantity })),
    currency: data.currency === "USD" ? "USD" : "XOF",
    customerName: text(data.customerName, 120), note: text(data.note, 600),
  };
}

type ProductSnapshot = { _id: unknown; title: string; price: number; discount?: number };

// Les prix viennent toujours de la base, jamais du navigateur. Montants en FCFA.
export function buildWhatsAppRequest(input: WhatsAppRequestInput, products: ReadonlyArray<ProductSnapshot>) {
  const known = new Map(products.map(product => [String(product._id), product]));
  const lines = input.items.flatMap(({ id, quantity }) => {
    const product = known.get(id);
    if (!product) return [];
    const unitPrice = discountedPrice(product.price, product.discount);
    return [{ productId: id, title: product.title, quantity, price: product.price, discount: product.discount ?? 0, unitPrice, lineTotal: unitPrice * quantity }];
  });
  if (!lines.length) return null;
  return {
    _id: input.requestId,
    status: WHATSAPP_REQUEST_STATUS,
    currency: input.currency,
    phone: input.phone,
    address: input.address,
    deliveryCountry: input.deliveryCountry,
    customerName: input.customerName,
    note: input.note,
    products: lines,
    productsTotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
    shippingCost: null, // à confirmer avec le client
  };
}
