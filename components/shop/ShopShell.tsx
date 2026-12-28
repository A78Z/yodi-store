"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import type { Category } from "@/lib/types/types";
import { useMenuCategories } from "@/lib/use-menu-categories";
import useStore from "@/lib/store-manage";
import { cartTotals, formatMoney } from "@/lib/pricing";
import { PHONES } from "@/lib/site";
import Flag from "@/components/home/Flag";
import ShopSearch from "./ShopSearch";
import SiteFooter from "./SiteFooter";
import styles from "./ShopShell.module.css";

function Logo({ width }: { width: number }) {
  return <Link href="/" className={styles.logo} aria-label="Yodi-K, retour à la boutique">
    <Image src="/logo-yodi-k.png" alt="Yodi-K" width={width} height={Math.round(width * 0.83)} priority sizes={`${width}px`} />
  </Link>;
}

function CurrencySwitch() {
  const currency = useStore(state => state.selectedCurrency);
  const setCurrency = useStore(state => state.setSelectedCurrency);
  return <div className={styles.currency} role="group" aria-label="Devise">
    {(["XOF", "USD"] as const).map(code => <button key={code} type="button" aria-pressed={currency === code} onClick={() => setCurrency(code)}>
      {code === "XOF" ? "FCFA" : "USD"}
    </button>)}
  </div>;
}

function useCartSummary() {
  const carts = useStore(state => state.carts);
  const currency = useStore(state => state.selectedCurrency);
  const usdRate = useStore(state => state.usdRate);
  const { quantity, subtotal } = cartTotals(carts);
  return { count: quantity, total: formatMoney(subtotal, currency, usdRate), label: `Mon panier, ${quantity} article${quantity > 1 ? "s" : ""}` };
}

function CartLink({ compact }: { compact?: boolean }) {
  const { count, label } = useCartSummary();
  return <Link href="/panier" data-panier={compact ? undefined : ""} className={compact ? styles.cartIcon : styles.cart} aria-label={label}>
    <ShoppingBag size={20} aria-hidden="true" />{!compact && <span>Mon panier</span>}
    {count > 0 && <span key={count} className={styles.count} aria-hidden="true">{count}</span>}
  </Link>;
}

// Téléphone : le panier reste sous le pouce dès qu'il contient un produit.
function CartBar() {
  const { count, total } = useCartSummary();
  const hidden = usePathname() === "/panier" || count === 0;
  return <>
    {/* Réserve sa hauteur en bas de page : la barre ne cache rien. */}
    {!hidden && <div className={styles.cartSpace} aria-hidden="true" />}
    <div className={styles.cartBar} data-hidden={hidden || undefined} data-panier="" inert={hidden}>
    <Link href="/panier">
      <ShoppingBag size={20} aria-hidden="true" /><span>Voir le panier</span>
      <span key={count} className={styles.count}><span className="sr-only">Articles : </span>{count}</span><strong>{total}</strong>
    </Link>
    </div>
  </>;
}

export default function ShopShell({ categories: initial, children }: { categories: Category[]; children: ReactNode }) {
  const pathname = usePathname();
  const setUsdRate = useStore(state => state.setUsdRate);
  const fallback = useMenuCategories(initial.length === 0);
  const categories = initial.length ? initial : fallback.categories;

  // Panier et devise sont relus après le premier affichage : le rendu du
  // navigateur reste ainsi identique à celui du serveur.
  useEffect(() => { void useStore.persist.rehydrate(); }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/currency", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (Number(data?.rate) > 0) setUsdRate(Number(data.rate)); })
      .catch(() => { /* Le dernier taux connu reste utilisé. */ });
    return () => controller.abort();
  }, [setUsdRate]);

  const current = (href: string) => pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "true" : undefined;
  const departments = <ul>
    <li><Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Tout</Link></li>
    {categories.map(category => <li key={category.id}><Link href={`/${category.slug}`} prefetch aria-current={current(`/${category.slug}`)}>{category.title}</Link></li>)}
  </ul>;

  return <>
    <a href="#contenu" className={styles.skip}>Aller au contenu</a>
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Boutique">
        <Logo width={148} />
        <ShopSearch id="recherche-ordinateur" />
        <nav aria-label="Rayons" className={styles.departments}>{departments}</nav>
        <div className={styles.tools}><CartLink /><CurrencySwitch /></div>
        <ul className={styles.phones} aria-label="Nous appeler">
          {PHONES.map(phone => <li key={phone.tel}><a href={`tel:${phone.tel}`}><Flag country={phone.country} />{phone.label}</a></li>)}
        </ul>
      </aside>
      <div className={styles.main}>
        <header className={styles.header}>
          <div className={styles.row}><Logo width={84} /><CurrencySwitch /><CartLink compact /></div>
          <ShopSearch id="recherche-mobile" />
          <nav aria-label="Rayons" className={styles.chips}>{departments}</nav>
        </header>
        <div id="contenu" tabIndex={-1} className={styles.content}>{children}</div>
      </div>
    </div>
    <SiteFooter categories={categories} />
    <CartBar />
  </>;
}
