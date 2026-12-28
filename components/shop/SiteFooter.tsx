"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { FaFacebook, FaInstagram, FaSnapchat, FaTiktok, FaWhatsapp } from "react-icons/fa";
import type { Category } from "@/lib/types/types";
import { PHONES, whatsappHref } from "@/lib/site";
import Flag from "@/components/home/Flag";
import styles from "./SiteFooter.module.css";

const SOCIALS = [
  { href: "https://www.facebook.com/yyodistores", label: "Facebook", Icon: FaFacebook },
  { href: "https://www.instagram.com/yodi_store", label: "Instagram", Icon: FaInstagram },
  { href: "https://tiktok.com/@yyodi2", label: "TikTok", Icon: FaTiktok },
  { href: "https://www.snapchat.com/add/yyodi-store", label: "Snapchat", Icon: FaSnapchat },
];

// Les colonnes apparaissent quand on arrive en bas. Elles ne sont cachées que par
// ce script : sans JavaScript, le pied de page reste visible.
function useReveal() {
  const element = useRef<HTMLElement>(null);
  useEffect(() => {
    const footer = element.current;
    if (!footer || matchMedia("(prefers-reduced-motion: reduce)").matches || footer.getBoundingClientRect().top < innerHeight) return;
    footer.dataset.reveal = "waiting";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      footer.dataset.reveal = "shown";
      observer.disconnect();
    }, { rootMargin: "0px 0px -40px" });
    observer.observe(footer);
    return () => { observer.disconnect(); delete footer.dataset.reveal; };
  }, []);
  return element;
}

export default function SiteFooter({ categories }: { categories: Category[] }) {
  return <footer ref={useReveal()} className={styles.footer}>
    <div className={styles.columns}>
      <div className={styles.brand}>
        <Image src="/logo-yodi-k.png" alt="Yodi-K" width={132} height={110} sizes="132px" />
        <p>Livraison au Sénégal et au Canada. Tu paies à la livraison.</p>
        <ul className={styles.socials} aria-label="Nous suivre">
          {SOCIALS.map(({ href, label, Icon }) => <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Yodi-K sur ${label} (nouvel onglet)`}><Icon aria-hidden="true" /></a></li>)}
        </ul>
      </div>
      <nav aria-labelledby="pied-boutique">
        <h2 id="pied-boutique">Boutique</h2>
        <ul className={styles.links}>
          <li><Link href="/">Tout</Link></li>
          {categories.map(category => <li key={category.id}><Link href={`/${category.slug}`}>{category.title}</Link></li>)}
        </ul>
      </nav>
      <nav aria-labelledby="pied-aide">
        <h2 id="pied-aide">Aide</h2>
        <ul className={styles.links}>
          <li><Link href="/contact">Contact</Link></li>
          <li><Link href="/conditions-de-vente">Conditions de vente</Link></li>
          <li><Link href="/mentions-legales">Mentions légales</Link></li>
        </ul>
      </nav>
      <section aria-labelledby="pied-commander">
        <h2 id="pied-commander">Commander</h2>
        <ul className={styles.phones}>
          {PHONES.map(phone => <li key={phone.tel}><a href={`tel:${phone.tel}`}><Flag country={phone.country} /><strong>{phone.label}</strong><span>{phone.role}</span></a></li>)}
        </ul>
        <a className={`bouton ${styles.whatsapp}`} href={whatsappHref("Bonjour Yodi-K, je voudrais commander.")} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={20} aria-hidden="true" />Écrire sur WhatsApp</a>
      </section>
    </div>
    <p className={styles.copyright}>© {new Date().getFullYear()} Yodi-K</p>
  </footer>;
}
