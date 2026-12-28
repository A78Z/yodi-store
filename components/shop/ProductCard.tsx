"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Check, Package, ShoppingBag } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import type { IProduct } from "@/lib/models/product";
import useStore from "@/lib/store-manage";
import WhatsAppOrderButton from "@/components/WhatsAppOrderButton";
import { formatProductName } from "@/lib/format";
import { discountedPrice, formatMoney, productHref } from "@/lib/pricing";
import { whatsappHref } from "@/lib/site";
import PhotoLink from "./PhotoLink";
import { useAddToCart } from "./useAddToCart";
import styles from "./ProductCard.module.css";

export default function ProductCard({ product, priority = false, detailed = false, heading: Heading = "h2" }: {
  product: IProduct; priority?: boolean; detailed?: boolean; heading?: "h2" | "h3";
}) {
  const currency = useStore(state => state.selectedCurrency);
  const usdRate = useStore(state => state.usdRate);
  const { add, added, remaining } = useAddToCart(product);
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const name = formatProductName(product.title);
  const discount = product.discount ?? 0;
  const price = formatMoney(discountedPrice(product.price, discount), currency, usdRate);
  const [initialAmount, unit] = formatMoney(product.price, currency, usdRate).split(/ (?=[A-Z]+$)/);
  const upcoming = product.disponible === false;
  const photo = product.imageUrl && product.imageUrl !== "/logo-yodi-k.png" ? product.imageUrl : "";

  return <article className={`${styles.card} ${detailed ? styles.detailed : ""}`}>
    <PhotoLink href={productHref(product)} className={styles.link}>
      <div className={styles.visual}>
        {photo && !failed ? <Image ref={image} src={photo} alt="" fill priority={priority} className={upcoming ? styles.upcoming : undefined}
          sizes={detailed ? "(max-width: 760px) 92vw, 45vw" : "(max-width: 760px) 46vw, (max-width: 1023px) 31vw, 28vw"} onError={() => setFailed(true)} />
          : <span className={styles.missing}><Package size={32} strokeWidth={1.3} aria-hidden="true" />Photo à venir</span>}
        {upcoming ? <span className={styles.tag}>Bientôt</span> : discount > 0 && <span className={styles.tag}>−{discount} %</span>}
      </div>
      <div className={styles.text}>
        <Heading>{name}</Heading>
        <p className={styles.price}>
          <strong><span className="sr-only">{discount > 0 ? "Prix réduit : " : "Prix : "}</span>{price}</strong>
          {discount > 0 && <s><span className="sr-only">Prix initial : </span>{initialAmount}<span className={styles.unit}> {unit}</span></s>}
        </p>
        {detailed && product.description && <p className={styles.description}>{product.description}</p>}
      </div>
    </PhotoLink>
    <div className={styles.actions}>
      {upcoming ? <a className={`bouton bouton-clair ${styles.order}`} href={whatsappHref(`Bonjour Yodi-K, préviens-moi quand « ${name} » sera disponible.`)} target="_blank" rel="noopener noreferrer"
        aria-label={`Être prévenu sur WhatsApp quand ${name} sera disponible`}><FaWhatsapp size={18} aria-hidden="true" />Me prévenir</a>
        : product.stock <= 0 ? <p className={styles.soldOut}>Épuisé</p> : <>
          <WhatsAppOrderButton label="Commander" className={styles.order} product={product} name={name} displayedPrice={price} />
          <button type="button" className={styles.add} data-added={added > 0 || undefined} disabled={remaining < 1} onClick={() => add(1, image.current)}
            aria-label={remaining > 0 ? `Ajouter ${name} au panier` : `Quantité maximale de ${name} atteinte dans le panier`}>
            {added ? <Check size={20} aria-hidden="true" /> : <ShoppingBag size={20} aria-hidden="true" />}
          </button>
        </>}
      <span className="sr-only" role="status">{added ? `${name} ajouté au panier` : ""}</span>
    </div>
  </article>;
}
