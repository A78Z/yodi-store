import type { Metadata } from "next";
import Link from "next/link";
import Notice from "@/components/shop/Notice";

export const metadata: Metadata = { title: "Page introuvable" };

export default function NotFound() {
  return <main className="page"><Notice title="Cette page n’existe pas">
    <p>Le lien est peut-être ancien. Tous nos soins sont dans la boutique.</p>
    <Link href="/" className="bouton">Voir tous les produits</Link>
  </Notice></main>;
}
