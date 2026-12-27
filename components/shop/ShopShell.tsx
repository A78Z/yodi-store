"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import type { Category } from "@/lib/types/types";
import { useMenuCategories } from "@/lib/use-menu-categories";
import useStore from "@/lib/store-manage";
import { PHONE_CA, PHONE_COMMERCIAL, PHONE_SN } from "@/lib/site";
import Flag from "@/components/home/Flag";
import Footer from "@/components/Footer";
import ShopSearch from "./ShopSearch";
import styles from "./ShopShell.module.css";

// Pages de l'ancien espace client : conservées, mais hors du parcours boutique.
const ACCOUNT_PAGES = /^\/(inscription|connexion|mot-de-passe-oublie|reset-password|profile)(\/|$)/;

const PHONES = [
  { ...PHONE_COMMERCIAL, country: "SN" },
  { ...PHONE_SN, country: "SN" },
  { ...PHONE_CA, country: "CA" },
] as const;

function Logo({ width, priority }: { width: number; priority?: boolean }) {
  return <Link href="/" className={styles.logo} aria-label="Yodi-K, retour à la boutique">
    <Image src="/logo-yodi-k.png" alt="Yodi-K" width={width} height={Math.round(width * 0.83)} priority={priority} sizes={`${width}px`} />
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

function CartLink({ withLabel }: { withLabel?: boolean }) {
  const count = useStore(state => state.carts.reduce((sum, item) => sum + item.quantity, 0));
  return <Link href="/panier" className={withLabel ? styles.cartWide : styles.cart} aria-label={`Mon panier, ${count} article${count > 1 ? "s" : ""}`}>
    <ShoppingBag size={19} aria-hidden="true" />{withLabel && <span>Mon panier</span>}
    {count > 0 && <span key={count} className={styles.badge} aria-hidden="true">{count}</span>}
  </Link>;
}

export default function ShopShell({ categories: initial, children }: { categories: Category[]; children: ReactNode }) {
  const pathname = usePathname();
  const setUsdRate = useStore(state => state.setUsdRate);
  const fallback = useMenuCategories(initial.length === 0);
  const categories = initial.length ? initial : fallback.categories;
  const accountPage = ACCOUNT_PAGES.test(pathname);

  useEffect(() => {
    if (accountPage) return;
    const controller = new AbortController();
    fetch("/api/currency", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (Number(data?.rate) > 0) setUsdRate(Number(data.rate)); })
      .catch(() => { /* Le dernier taux connu reste utilisé. */ });
    return () => controller.abort();
  }, [setUsdRate, accountPage]);

  if (accountPage) return children;

  const isActive = (slug: string) => pathname === `/${slug}` || pathname.startsWith(`/${slug}/`);

  return <>
    <a href="#contenu" className={styles.skip}>Aller aux produits</a>
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Boutique">
        <Logo width={150} priority />
        <ShopSearch id="recherche-ordinateur" />
        <nav aria-label="Rayons" className={styles.departments}>
          <p>Rayons</p>
          <ul>
            <li><Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Tout</Link></li>
            {categories.map(category => <li key={category.id}>
              <Link href={`/${category.slug}`} aria-current={isActive(category.slug) ? (pathname === `/${category.slug}` ? "page" : "true") : undefined}>{category.title}</Link>
              {isActive(category.slug) && !!category.subcategories?.length && <ul>
                {category.subcategories.map(sub => <li key={sub.id}><Link href={`/${category.slug}/${sub.slug}`} aria-current={pathname === `/${category.slug}/${sub.slug}` ? "page" : undefined}>{sub.title}</Link></li>)}
              </ul>}
            </li>)}
          </ul>
        </nav>
        <div className={styles.tools}><CartLink withLabel /><CurrencySwitch /></div>
        <ul className={styles.phones} aria-label="Nous appeler">
          {PHONES.map(phone => <li key={phone.tel}><a href={`tel:${phone.tel}`}><Flag country={phone.country} />{phone.label}</a></li>)}
        </ul>
      </aside>

      <div className={styles.main}>
        <header className={styles.mobileHeader}>
          <div className={styles.mobileRow}><Logo width={92} priority /><CurrencySwitch /><CartLink /></div>
          <ShopSearch id="recherche-mobile" />
          <nav aria-label="Rayons" className={styles.chips}>
            <ul>
              <li><Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Tout</Link></li>
              {categories.map(category => <li key={category.id}><Link href={`/${category.slug}`} aria-current={isActive(category.slug) ? "true" : undefined}>{category.title}</Link></li>)}
            </ul>
          </nav>
        </header>
        <div id="contenu" tabIndex={-1} className={styles.content}>{children}</div>
      </div>
    </div>
    <Footer />
  </>;
}
