import Link from "next/link";
import Notice from "@/components/shop/Notice";

export default function ProductNotFound() {
  return <main className="page"><Notice title="Ce produit n’est plus en vente">
    <p>Il a peut-être été retiré ou remplacé. Regarde les soins disponibles.</p>
    <Link href="/" className="bouton">Voir tous les produits</Link>
  </Notice></main>;
}
