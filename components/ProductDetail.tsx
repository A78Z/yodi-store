"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Package, ShoppingBag, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import type { IProduct } from "@/lib/models/product";
import useStore from "@/lib/store-manage";
import { formatProductName } from "@/lib/format";
import { discountedPrice, formatMoney } from "@/lib/pricing";
import { photoArrived } from "@/lib/motion";
import { whatsappHref } from "@/lib/site";
import { trackViewContent } from "@/components/MetaPixel";
import WhatsAppOrderButton from "@/components/WhatsAppOrderButton";
import QuantityPicker from "@/components/shop/QuantityPicker";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import styles from "./ProductDetail.module.css";

export default function ProductDetail({ product, categoryTitle }: { product: IProduct; categoryTitle: string }) {
  const currency = useStore(state => state.selectedCurrency);
  const usdRate = useStore(state => state.usdRate);
  const { add, added, inCart, remaining } = useAddToCart(product);
  const [quantity, setQuantity] = useState(1);
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const id = String(product._id);
  const name = formatProductName(product.title);
  const discount = product.discount ?? 0;
  const priceXof = discountedPrice(product.price, discount);
  const price = formatMoney(priceXof, currency, usdRate);
  const upcoming = product.disponible === false;
  const orderable = !upcoming && product.stock > 0;
  const photo = !failed && product.imageUrl && product.imageUrl !== "/logo-yodi-k.png" ? product.imageUrl : "";

  // Une vue par fiche ouverte : changer de devise ne compte pas une seconde fois.
  useEffect(() => {
    trackViewContent({ id, name: product.title, category: product.category, price: priceXof, currency: "XOF" });
  }, [id, product.title, product.category, priceXof]);

  // La photo de la carte attend que celle-ci soit prête avant de s'agrandir.
  useEffect(() => {
    const element = image.current;
    if (!element) return photoArrived();
    void element.decode().catch(() => {}).then(photoArrived);
  }, []);

  return <article className={styles.product}>
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={styles.photo} disabled={!photo} data-photo-fiche="" style={{ viewTransitionName: "photo-produit" }} aria-label={`Agrandir la photo de ${name}`}>
          {photo ? <Image ref={image} src={photo} alt={name} fill priority quality={85} sizes="(max-width: 860px) 94vw, 46vw" onError={() => setFailed(true)} />
            : <span className={styles.missing}><Package size={36} strokeWidth={1.3} aria-hidden="true" />Photo à venir</span>}
        </button>
      </DialogTrigger>
      <DialogContent className={styles.lightbox} showCloseButton={false}>
        <DialogTitle className="sr-only">{name}</DialogTitle>
        <DialogDescription className="sr-only">Photo agrandie du produit</DialogDescription>
        {photo && <Image src={photo} alt={name} fill quality={90} sizes="96vw" />}
        <DialogClose className={styles.close} aria-label="Fermer la photo"><X size={24} aria-hidden="true" /></DialogClose>
      </DialogContent>
    </Dialog>

    <div className={styles.text}>
      <Link href={`/${product.category}`} className="lien">{categoryTitle}</Link>
      <h1>{name}</h1>
      <p className={styles.price}>
        <strong><span className="sr-only">{discount > 0 ? "Prix réduit : " : "Prix : "}</span>{price}</strong>
        {discount > 0 && <><s><span className="sr-only">Prix initial : </span>{formatMoney(product.price, currency, usdRate)}</s><span className={styles.discount}>−{discount} %</span></>}
      </p>
      {product.description && <p className={styles.description}>{product.description}</p>}

      {orderable ? <div className={styles.buy}>
        <div className={styles.row}>
          <QuantityPicker value={quantity} max={product.stock} onChange={setQuantity} aria-label="Quantité" />
          <WhatsAppOrderButton label="Commander" className={styles.order} product={product} initialQuantity={quantity} name={name} displayedPrice={price} />
        </div>
        <button type="button" className="bouton bouton-clair" disabled={!added && remaining < quantity} onClick={() => add(quantity, image.current)}>
          {added ? <Check size={20} aria-hidden="true" /> : <ShoppingBag size={20} aria-hidden="true" />}
          {added ? "Ajouté au panier" : remaining < quantity ? "Quantité maximale dans le panier" : "Ajouter au panier"}
        </button>
        <p className={styles.note} role="status">{inCart > 0 ? `${inCart} dans ton panier. ` : ""}Tu paies à la livraison, au Sénégal comme au Canada.</p>
      </div> : <div className={styles.buy}>
        <p className={styles.unavailable}>{upcoming ? "Bientôt disponible" : "Épuisé pour le moment"}</p>
        <a className="bouton" href={whatsappHref(`Bonjour Yodi-K, préviens-moi quand « ${name} » sera disponible.`)} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={20} aria-hidden="true" />Me prévenir sur WhatsApp</a>
      </div>}

      {!!product.benefits?.length && <section className={styles.detail}><h2>Bienfaits</h2><ul>{product.benefits.map((benefit, index) => <li key={index}>{benefit}</li>)}</ul></section>}
      {product.usage && <section className={styles.detail}><h2>Utilisation</h2><p>{product.usage}</p></section>}
    </div>
  </article>;
}
