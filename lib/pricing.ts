// Calcul et affichage des prix (mêmes règles que le carrousel actuel).
// Les prix sont stockés en FCFA (XOF) ; l'USD est converti via usdRate.

export type Currency = "XOF" | "USD";

export function discountedPrice(price: number, discount?: number): number {
  return discount && discount > 0 ? price - (price * discount) / 100 : price;
}

export function formatMoney(amountXof: number, currency: Currency, usdRate: number): string {
  if (currency === "XOF") {
    return `${new Intl.NumberFormat("fr-FR").format(Math.round(amountXof))} FCFA`;
  }
  return `${(amountXof / Number(usdRate || 1)).toFixed(2)} USD`;
}

export function productHref(product: { _id: unknown; category: string; subCategory?: string }): string {
  return `/${product.category}/${product.subCategory || "product"}/${String(product._id)}`;
}

// Lignes du résumé : la remise affichée est l'écart entre les deux montants affichés,
// pour que « sous-total − remise = total » tombe juste à l'écran malgré les arrondis.
export function cartSummary(items: Parameters<typeof cartTotals>[0], currency: Currency, usdRate: number) {
  const { subtotal, savings } = cartTotals(items);
  const step = currency === "XOF" ? 1 : Number(usdRate || 1) / 100;
  const shown = (amount: number) => Math.round(amount / step) * step;
  const discount = shown(subtotal + savings) - shown(subtotal);
  const money = (amount: number) => formatMoney(amount, currency, usdRate);
  return { gross: money(shown(subtotal + savings)), discount: discount > step / 2 ? money(discount) : null, total: money(shown(subtotal)) };
}

// Keep full XOF precision until display, including when several units are ordered.
export function cartTotals(items: ReadonlyArray<{ price: number; discount?: number; quantity: number }>) {
  return items.reduce((totals, item) => ({
    quantity: totals.quantity + item.quantity,
    subtotal: totals.subtotal + discountedPrice(item.price, item.discount) * item.quantity,
    savings: totals.savings + (item.price - discountedPrice(item.price, item.discount)) * item.quantity,
  }), { quantity: 0, subtotal: 0, savings: 0 });
}
