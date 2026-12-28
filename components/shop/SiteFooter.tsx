"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaInstagram, FaSnapchatGhost, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { ArrowUp } from "lucide-react";
import type { Category } from "@/lib/types/types";
import { PHONES, SITE_URL, whatsappHref } from "@/lib/site";
import Flag from "@/components/home/Flag";
import styles from "./SiteFooter.module.css";

const SOCIALS = [
  { href: "https://www.facebook.com/yyodistores", label: "Facebook", Icon: FaFacebookF },
  { href: "https://www.instagram.com/yodi_store", label: "Instagram", Icon: FaInstagram },
  { href: "https://tiktok.com/@yyodi2", label: "TikTok", Icon: FaTiktok },
  { href: "https://www.snapchat.com/add/yyodi-store", label: "Snapchat", Icon: FaSnapchatGhost },
];

const HELP = [
  { href: "/contact", label: "Contact" },
  { href: "/conditions-de-vente", label: "Conditions de vente" },
  { href: "/mentions-legales", label: "Mentions légales" },
];

// Sans numéro, WhatsApp laisse le client choisir à qui envoyer le message.
const SHARE = `https://wa.me/?text=${encodeURIComponent(`Découvre les soins Yodi-K pour les cheveux, la barbe et la peau : ${SITE_URL}`)}`;

// Chaque bloc apparaît quand il arrive à l'écran. Il n'est caché que par ce
// script : sans JavaScript, le pied de page reste visible.
function useReveal() {
  const element = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!element.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const blocks = (Array.from(element.current.children) as HTMLElement[]).filter(block => block.getBoundingClientRect().top >= innerHeight);
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.reveal = "shown";
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -40px" });
    for (const block of blocks) { block.dataset.reveal = "waiting"; observer.observe(block); }
    return () => { observer.disconnect(); for (const block of blocks) delete block.dataset.reveal; };
  }, []);
  return element;
}

function FooterLinks({ id, title, links, className }: { id: string; title: string; links: { href: string; label: string }[]; className?: string }) {
  return <nav aria-labelledby={id}>
    <h3 id={id}>{title}</h3>
    <ul className={className ? `${styles.links} ${className}` : styles.links}>
      {links.map(({ href, label }) => <li key={href}><Link href={href}><span>{label}</span></Link></li>)}
    </ul>
  </nav>;
}

export default function SiteFooter({ categories }: { categories: Category[] }) {
  // `categories` ne contient que les rayons ayant au moins un produit en vente (lib/catalog.ts).
  const departments = [{ href: "/", label: "Tout" }, ...categories.map(({ slug, title }) => ({ href: `/${slug}`, label: title }))];

  return <footer ref={useReveal()} className={styles.footer}>
    <section className={styles.invitation} aria-labelledby="pied-question">
      <h2 id="pied-question">Une question sur un soin&nbsp;?</h2>
      <div>
        <a className={`bouton ${styles.whatsapp}`} href={whatsappHref("Bonjour Yodi-K, j'ai une question sur un soin.")} target="_blank" rel="noopener noreferrer"><FaWhatsapp aria-hidden="true" />Écrire sur WhatsApp</a>
      </div>
    </section>
    <ul className={styles.phones} aria-label="Nous appeler">
      {PHONES.map(phone => <li key={phone.tel}>
        <a href={`tel:${phone.tel}`}><span><Flag country={phone.country} />{phone.role}</span><strong>{phone.label}</strong></a>
      </li>)}
    </ul>
    <div className={styles.columns}>
      <div className={styles.brand}>
        <Image src="/logo-yodi-k.png" alt="Yodi-K" width={132} height={110} sizes="132px" />
        <p>Livraison au Sénégal et au Canada. Tu paies à la livraison.</p>
        <ul className={styles.socials} aria-label="Nous suivre">
          {SOCIALS.map(({ href, label, Icon }) => <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Yodi-K sur ${label} (nouvel onglet)`}><Icon aria-hidden="true" /></a></li>)}
        </ul>
      </div>
      <FooterLinks id="pied-boutique" title="Boutique" links={departments} className={styles.departments} />
      <FooterLinks id="pied-aide" title="Aide" links={HELP} />
    </div>
    <div className={styles.signature}>
      <p className={`titre ${styles.name}`} aria-hidden="true">Yodi-K
        <svg viewBox="0 0 100 15" preserveAspectRatio="none"><path d="M2 9C22 4 48 3 74 5c10 1 18 0 24-2 2 0 2 2 0 3-9 3-19 3-29 2C46 6 24 8 4 12c-3 1-4-2-2-3Z" /></svg>
      </p>
      <div className={styles.share}>
        <p className="titre">Un proche cherche un bon soin&nbsp;?</p>
        <a className="bouton bouton-clair" href={SHARE} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={20} aria-hidden="true" />Partager la boutique</a>
      </div>
    </div>
    <div className={styles.end}>
      <p>© {new Date().getFullYear()} Yodi-K</p>
      {/* Défilement doux ou immédiat selon `scroll-behavior` (app/globals.css). */}
      <button type="button" onClick={() => scrollTo({ top: 0 })}><span>Retour en haut</span><ArrowUp size={18} aria-hidden="true" /></button>
    </div>
  </footer>;
}
