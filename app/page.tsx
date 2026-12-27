import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogLoading from "@/components/shop/CatalogLoading";
import HowToOrder from "@/components/shop/HowToOrder";
import Notice from "@/components/shop/Notice";
import ProductGrid from "@/components/shop/ProductGrid";
import { getProductPage } from "@/lib/product-query";
import { PHONE_COMMERCIAL } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

const QUERY = "limit=24";

// L'accueil EST le catalogue : les produits d'abord, rien avant eux.
async function Catalog() {
  const catalog = await getProductPage(new URLSearchParams(QUERY)).catch(error => {
    console.error("Error fetching home products:", error);
    return null;
  });
  return <main className="page">
    {catalog?.products.length ? <>
      <h1 className="page-titre">Nos soins cheveux, barbe et peau</h1>
      <ProductGrid initialData={catalog} query={QUERY} />
    </> : <Notice title="Les produits ne s’affichent pas">
      <p>Recharge la page dans un instant, ou commande par téléphone au <a className="lien" href={`tel:${PHONE_COMMERCIAL.tel}`}>{PHONE_COMMERCIAL.label}</a>.</p>
    </Notice>}
    <HowToOrder />
  </main>;
}

// Le contenu arrive en flux : isolé dans Suspense, il s'active sans gêner le menu
// (sinon React signale parfois l'erreur 418).
export default function Home() {
  return <Suspense fallback={<CatalogLoading />}><Catalog /></Suspense>;
}
