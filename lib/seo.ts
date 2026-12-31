import { discountedPrice, formatMoney } from "./pricing.ts";
import { formatProductName } from "./format.ts";

// Textes pour Google et les aperçus de liens, tirés des vrais produits : rien d'inventé.
const MAX_DESCRIPTION = 160;

export function shorten(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")}…`;
}

export const productDescription = (product: { description?: string; price: number; discount?: number }): string =>
  shorten(`${formatMoney(discountedPrice(product.price, product.discount), "XOF", 1).replace(/\s/g, " ")}, paiement à la livraison. ${product.description ?? ""}`);

export function categoryDescription(products: ReadonlyArray<{ title: string; price: number; discount?: number }>): string | undefined {
  if (!products.length) return undefined;
  const from = Math.min(...products.map(product => discountedPrice(product.price, product.discount)));
  const names = [...new Set(products.map(product => formatProductName(product.title)))].slice(0, 3).join(", ");
  return shorten(`${names}. Dès ${formatMoney(from, "XOF", 1).replace(/\s/g, " ")}, commande sur WhatsApp et paiement à la livraison au Sénégal et au Canada.`, 200);
}

// Les photos enregistrées en base ont une version légère ; les autres sont servies telles quelles.
export function shareImage(imageUrl?: string): string {
  if (!imageUrl) return "/logo-yodi-k.png";
  return imageUrl.replace(/^(\/api\/product-images\/[a-f\d]{24})(?=\?|$)/i, "$1/partage");
}

// `<` est échappé : un texte de produit ne peut pas fermer la balise script.
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
