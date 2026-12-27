"use client";

import Link from "next/link";
import Notice from "@/components/shop/Notice";

export default function CategoryError({ reset }: { reset: () => void }) {
  return <main className="page" role="alert"><Notice title="Les produits ne s’affichent pas">
    <p>La connexion à la boutique a échoué. Réessaie dans un instant.</p>
    <button type="button" className="bouton" onClick={reset}>Réessayer</button>
    <Link href="/" className="lien">Retour à la boutique</Link>
  </Notice></main>;
}
