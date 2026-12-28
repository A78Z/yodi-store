"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2 } from "lucide-react";
import useStore, { type CartSnapshot } from "@/lib/store-manage";
import { cartSummary, discountedPrice, formatMoney, productHref } from "@/lib/pricing";
import { formatProductName } from "@/lib/format";
import WhatsAppOrderButton from "@/components/WhatsAppOrderButton";
import Notice from "@/components/shop/Notice";
import QuantityPicker from "@/components/shop/QuantityPicker";
import styles from "./page.module.css";

function subscribeHydration(onChange: () => void) {
  const unsubscribe = useStore.persist.onFinishHydration(onChange);
  return unsubscribe;
}
const hydrationSnapshot = () => useStore.persist.hasHydrated();
const serverSnapshot = () => false;

export default function CartPage() {
  const { carts, updateToCart, removeFromCart, refreshCart, selectedCurrency, usdRate } = useStore();
  const hydrated = useSyncExternalStore(subscribeHydration, hydrationSnapshot, serverSnapshot);
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  // Le panier est gardé dans le téléphone : on relit prix et stock en base pour
  // que le message WhatsApp n'annonce jamais un ancien prix.
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const ids = [...new Set(useStore.getState().carts.map(cart => cart.id))];
    void Promise.all(ids.map(async (id): Promise<[string, CartSnapshot | null] | null> => {
      try {
        const response = await fetch(`/api/products/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (response.status === 404) return [id, null];
        return response.ok ? [id, await response.json()] : null;
      } catch { return null; }
    })).then(entries => { if (active) refreshCart(new Map(entries.filter(entry => entry !== null))); });
    return () => { active = false; };
  }, [hydrated, refreshCart]);
  const summary = cartSummary(carts, selectedCurrency, usdRate);
  const money = (amount: number) => formatMoney(amount, selectedCurrency, usdRate);

  if (!hydrated) return <main className="page"><h1 className="page-titre">Mon panier</h1><p role="status">Ouverture du panier…</p></main>;
  if (!carts.length) return <main className="page"><Notice title="Ton panier est vide" photo="/gallery/refonte/soin-04.jpg">
    <p role="status">{message || "Ajoute un soin, puis envoie ta commande sur WhatsApp."}</p>
    <Link href="/" className="bouton">Voir les produits</Link>
  </Notice></main>;

  return <main className={`page ${styles.page}`}>
    <h1 ref={heading} tabIndex={-1} className="page-titre">Mon panier</h1>
    <p className="sr-only" role="status">{message}</p>
    <div className={styles.layout}>
      <ul className={styles.list} aria-label="Produits du panier">
        {carts.map(cart => {
          const name = formatProductName(cart.title);
          const unitPrice = discountedPrice(cart.price, cart.discount);
          const href = productHref({ ...cart, _id: cart.id });
          const gone = cart.disponible === false || cart.stock < 1;
          return <li key={cart.id} className={styles.item}>
            <Link href={href} className={styles.photo} tabIndex={-1} aria-hidden="true">
              {cart.imageUrl ? <Image src={cart.imageUrl} alt="" fill sizes="150px" /> : <ShoppingBag size={24} />}
            </Link>
            <div className={styles.details}>
              <h2><Link href={href}>{name}</Link></h2>
              <p className={styles.unit}>{money(unitPrice)}{(cart.discount ?? 0) > 0 && <> <s><span className="sr-only">au lieu de </span>{money(cart.price)}</s></>}</p>
              <div className={styles.controls}>
                <QuantityPicker value={cart.quantity} max={cart.stock} onChange={quantity => updateToCart(cart.id, quantity)} label={` de ${name}`} aria-label={`Quantité de ${name}`} />
                <button type="button" className={styles.remove} aria-label={`Retirer ${name} du panier`} onClick={event => {
                  const keyboard = event.detail === 0;
                  removeFromCart(cart.id);
                  setMessage(`${name} retiré du panier.`);
                  if (keyboard) requestAnimationFrame(() => heading.current?.focus());
                }}><Trash2 size={20} aria-hidden="true" /></button>
                <strong className={styles.total}><span className="sr-only">Total : </span>{money(unitPrice * cart.quantity)}</strong>
              </div>
              {gone ? <p className={styles.problem} role="alert">Ce produit n’est plus disponible. Retire-le pour commander.</p>
                : cart.quantity > cart.stock && <p className={styles.problem} role="alert">Il en reste {cart.stock}. Diminue la quantité pour commander.</p>}
            </div>
          </li>;
        })}
      </ul>
      <section className={styles.summary} aria-label="Total de la commande">
        <dl>
          <div><dt>Sous-total</dt><dd>{summary.gross}</dd></div>
          {summary.discount && <div><dt>Remise</dt><dd>−{summary.discount}</dd></div>}
          <div><dt>Livraison</dt><dd>À confirmer sur WhatsApp</dd></div>
          <div className={styles.sum}><dt>Total</dt><dd aria-live="polite">{summary.total}</dd></div>
        </dl>
        <WhatsAppOrderButton cartItems={carts} />
        <p>Tu vérifies le message avant de l’envoyer et tu paies à la livraison.</p>
        <Link href="/" className="lien">Ajouter un autre soin</Link>
      </section>
    </div>
  </main>;
}
