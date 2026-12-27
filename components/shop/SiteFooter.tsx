import Image from "next/image";
import Link from "next/link";
import { FaFacebook, FaInstagram, FaSnapchat, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { PHONES, whatsappHref } from "@/lib/site";
import Flag from "@/components/home/Flag";
import styles from "./SiteFooter.module.css";

const SOCIALS = [
  { href: "https://www.facebook.com/yyodistores", label: "Facebook", Icon: FaFacebook },
  { href: "https://www.instagram.com/yodi_store", label: "Instagram", Icon: FaInstagram },
  { href: "https://tiktok.com/@yyodi2", label: "TikTok", Icon: FaTiktok },
  { href: "https://www.snapchat.com/add/yyodi-store", label: "Snapchat", Icon: FaSnapchat },
];

export default function SiteFooter() {
  return <footer className={styles.footer}>
    <div className={styles.brand}>
      <Image src="/logo-yodi-k.png" alt="Yodi-K" width={104} height={86} sizes="104px" />
      <p>Livraison au Sénégal et au Canada.<br />Tu paies à la livraison.</p>
    </div>
    <ul className={styles.phones} aria-label="Téléphones">
      {PHONES.map(phone => <li key={phone.tel}><a href={`tel:${phone.tel}`}><Flag country={phone.country} /><strong>{phone.label}</strong><span>{phone.role}</span></a></li>)}
    </ul>
    <nav aria-label="Informations" className={styles.links}>
      <Link href="/contact">Contact</Link>
      <Link href="/condition-dutilisations">Conditions de vente</Link>
      <Link href="/mentions-legales">Mentions légales</Link>
    </nav>
    <ul className={styles.socials} aria-label="Nous suivre">
      <li><a href={whatsappHref()} target="_blank" rel="noopener noreferrer" aria-label="Yodi-K sur WhatsApp (nouvel onglet)"><FaWhatsapp aria-hidden="true" /></a></li>
      {SOCIALS.map(({ href, label, Icon }) => <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Yodi-K sur ${label} (nouvel onglet)`}><Icon aria-hidden="true" /></a></li>)}
    </ul>
    <p className={styles.copyright}>© {new Date().getFullYear()} Yodi-K</p>
  </footer>;
}
