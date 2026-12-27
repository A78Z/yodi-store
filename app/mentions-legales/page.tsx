import type { Metadata } from "next";
import Link from "next/link";
import { PHONES, whatsappHref } from "@/lib/site";
import styles from "@/components/shop/Legal.module.css";

export const metadata: Metadata = {
  title: "Mentions légales et données personnelles",
  description: "Qui édite la boutique Yodi-K et comment tes informations sont utilisées.",
  alternates: { canonical: "/mentions-legales" },
};

export default function LegalPage() {
  return <main className="page"><div className={styles.legal}>
    <h1 className="page-titre">Mentions légales</h1>
    <p className={styles.date}>Mises à jour le 27 décembre 2026</p>
    <section><h2>Éditeur du site</h2>
      <p>Ce site est édité par Yodi-K (yodi-store), boutique de produits de beauté au Sénégal et au Canada.</p>
      <ul>{PHONES.map(phone => <li key={phone.tel}>{phone.role} : <a className="lien" href={`tel:${phone.tel}`}>{phone.label}</a></li>)}</ul>
    </section>
    <section><h2>Hébergement</h2>
      <p>Le site est hébergé par Vercel Inc., États-Unis (<a className="lien" href="https://vercel.com" target="_blank" rel="noopener noreferrer">vercel.com</a>).</p>
    </section>
    <section><h2>Tes informations</h2>
      <p>Le site ne crée pas de compte client et n’envoie pas d’e-mail.</p>
      <ul>
        <li>Quand tu prépares une commande, nous enregistrons les produits choisis, ton numéro de téléphone, ton adresse ou ton quartier, ton pays et, si tu les donnes, ton nom et ton mot pour le vendeur. Ils servent à traiter ta commande et à te livrer.</li>
        <li>Le message part ensuite sur WhatsApp, un service de Meta qui applique ses propres règles.</li>
        <li>Le formulaire de contact ouvre seulement WhatsApp : le site n’enregistre pas ce que tu y écris.</li>
        <li>Ton panier et la devise choisie restent dans ton navigateur.</li>
        <li>Le site utilise le pixel Meta pour mesurer les visites, les produits vus et les ajouts au panier. Meta reçoit pour cela des données techniques, comme ton adresse IP et le type de navigateur.</li>
      </ul>
    </section>
    <section><h2>Anciens comptes clients</h2>
      <p>Les comptes ne sont plus utilisés et il n’est plus possible de s’y connecter. Les informations déjà enregistrées ne servent plus à la boutique.</p>
      <p>Pour consulter, corriger ou faire supprimer tes informations, écris-nous sur <a className="lien" href={whatsappHref("Bonjour Yodi-K, j’ai une demande au sujet de mes informations personnelles.")} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
    </section>
    <section><h2>Commandes</h2>
      <p>Les règles de commande, de livraison et de paiement sont dans les <Link className="lien" href="/condition-dutilisations">conditions générales de vente</Link>.</p>
    </section>
  </div></main>;
}
