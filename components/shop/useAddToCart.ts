"use client";

import { useEffect, useRef, useState } from "react";
import type { IProduct } from "@/lib/models/product";
import useStore from "@/lib/store-manage";
import { discountedPrice } from "@/lib/pricing";
import { remainingProductQuantity } from "@/lib/product-quantity";
import { flyToCart } from "@/lib/motion";
import { sendToCAPI, trackAddToCart } from "@/components/MetaPixel";

const quantityInCart = (id: string) => useStore.getState().carts.reduce((sum, item) => item.id === id ? sum + item.quantity : sum, 0);

// Ajout au panier, partagé par la carte et la fiche : même contrôle du stock,
// même suivi, même mouvement.
export function useAddToCart(product: IProduct) {
  const id = String(product._id);
  const addToCart = useStore(state => state.addToCart);
  const inCart = useStore(state => state.carts.reduce((sum, item) => item.id === id ? sum + item.quantity : sum, 0));
  const [added, setAdded] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const remaining = product.disponible === false ? 0 : remainingProductQuantity(product.stock, inCart);

  const add = (quantity: number, photo: HTMLElement | null) => {
    // Relire le panier au clic : un autre composant a pu le modifier.
    if (product.disponible === false || remainingProductQuantity(product.stock, quantityInCart(id)) < quantity) return;
    addToCart({ ...product, id, quantity });
    flyToCart(photo);
    const price = discountedPrice(product.price, product.discount);
    const currency = "XOF"; // les montants ci-dessous sont en FCFA, quelle que soit la devise affichée
    const eventId = trackAddToCart({ id, name: product.title, price, quantity, currency });
    void sendToCAPI("AddToCart", {
      content_ids: [id], content_name: product.title, content_type: "product", value: price * quantity, currency, num_items: quantity,
    }, eventId);
    setAdded(quantity);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(0), 1800);
  };
  return { add, added, inCart, remaining };
}
