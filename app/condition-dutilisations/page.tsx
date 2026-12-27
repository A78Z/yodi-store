import type { Metadata } from "next";
import Link from "next/link";
import { PHONE_COMMERCIAL, PHONE_SN, whatsappHref } from "@/lib/site";
import styles from "@/components/shop/Legal.module.css";

export const metadata: Metadata = {
  title: "Conditions générales de vente",
  description: "Commande sur WhatsApp, livraison et paiement : les conditions de vente de la boutique Yodi-K.",
  alternates: { canonical: "/condition-dutilisations" },
};

export default function TermsPage() {
  return <main className="page"><div className={styles.legal}>
    <h1 className="page-titre">Conditions générales de vente</h1>
    <p className={styles.date}>Mises à jour le 27 décembre 2026</p>
    <section><h2>Article 1. La boutique</h2>
      <p>yodi-store est une boutique en ligne spécialisée dans la vente de produits de beauté, de maquillage, de parfums, de produits d’hygiène et d’accessoires pour les cheveux, le visage et le corps, pour homme et femme. Le site propose également des gammes diverses, comme les produits intimes.</p>
    </section>
    <section><h2>Article 2. Acceptation des conditions</h2>
      <p>Les présentes conditions générales de vente (« CGV ») régissent la vente et l’achat des produits présentés sur le site https://www.yodi-k.com (ci-après « yodi-store »). Elles concernent exclusivement les personnes physiques non commerçantes et doivent être acceptées lors de tout achat. Tous les achats sont conclus à titre non professionnel.</p>
    </section>
    <section><h2>Article 3. Commande</h2>
      <p>La commande se fait sur WhatsApp, au {PHONE_COMMERCIAL.label}. Aucun compte client n’est nécessaire.</p>
      <ul>
        <li>L’acheteur choisit ses produits et indique son numéro de téléphone, son adresse ou son quartier et son pays de livraison.</li>
        <li>Le site prépare un message récapitulatif, que l’acheteur vérifie puis envoie lui-même sur WhatsApp.</li>
        <li>La commande est conclue lorsque yodi-store confirme sur WhatsApp la disponibilité des produits et le montant total, livraison comprise, et que l’acheteur accepte ce montant.</li>
      </ul>
    </section>
    <section><h2>Article 4. Disponibilité</h2>
      <p>Les offres sont valables tant qu’elles sont affichées sur le site et dans la limite des stocks disponibles.</p>
      <p>Si un produit devient indisponible après la commande, l’acheteur est prévenu dès que possible par téléphone ou sur WhatsApp. La commande est alors annulée en totalité ou en partie, et yodi-store propose de la renouveler sans le produit manquant. Comme le paiement a lieu à la livraison, aucune somme n’est due pour un produit annulé.</p>
    </section>
    <section><h2>Article 5. Livraison</h2>
      <p>yodi-store livre au Sénégal et au Canada. Les frais de livraison sont confirmés sur WhatsApp avant l’envoi.</p>
      <p>Au Sénégal, le délai de livraison est de moins de 24 h dans la région de Dakar et de 72 h dans les autres régions, hors dimanche et jours fériés. Pour le Canada, le délai est confirmé sur WhatsApp.</p>
    </section>
    <section><h2>Article 6. Paiement</h2>
      <p>Le paiement s’effectue à la livraison, à la réception de la commande. Le site ne propose aucun paiement en ligne et ne demande jamais de coordonnées bancaires.</p>
    </section>
    <section><h2>Une question ?</h2>
      <p>Écris-nous sur <a className="lien" href={whatsappHref("Bonjour Yodi-K, j’ai une question sur les conditions de vente.")} target="_blank" rel="noopener noreferrer">WhatsApp</a> ou appelle le <a className="lien" href={`tel:${PHONE_SN.tel}`}>{PHONE_SN.label}</a>. L’utilisation de tes informations est expliquée dans les <Link className="lien" href="/mentions-legales">mentions légales</Link>.</p>
    </section>
  </div></main>;
}
