import Image from "next/image";
import { FaWhatsapp } from "react-icons/fa";
import { whatsappHref } from "@/lib/site";
import styles from "./HowToOrder.module.css";

// Seul bloc de l'accueil après les produits : la réponse à « et maintenant ? ».
export default function HowToOrder() {
  return <section className={styles.block} aria-labelledby="comment-commander">
    <div className={styles.photo}><Image src="/gallery/refonte/soin-09.jpg" alt="Un homme barbu présente deux boîtes de Baume Barbe Yodi-K" fill sizes="(max-width: 760px) 92vw, 38vw" /></div>
    <div className={styles.text}>
      <h2 id="comment-commander">Tu commandes sur WhatsApp, tu paies à la livraison</h2>
      <ol>
        <li>Choisis ton soin et appuie sur « Commander ».</li>
        <li>Donne ton numéro et ton adresse ou ton quartier.</li>
        <li>Envoie le message déjà écrit. Nous confirmons avec toi les frais de livraison.</li>
      </ol>
      <a className="bouton bouton-clair" href={whatsappHref("Bonjour Yodi-K, j’ai une question.")} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={20} aria-hidden="true" />Poser une question</a>
    </div>
  </section>;
}
