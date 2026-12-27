import { Suspense } from "react";
import HomeFooter from "@/components/home/HomeFooter";
import ProductGrid from "@/components/shop/ProductGrid";
import styles from "@/components/shop/ShopHome.module.css";
import { getProductPage } from "@/lib/product-query";
import { getVisibleUnivers } from "@/lib/catalog";
import { getManagedGallery } from "@/lib/manual-gallery-data";
import { completeHomeGallery } from "@/lib/home-gallery";
import { PHONE_COMMERCIAL } from "@/lib/site";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 24;

// L'accueil EST le catalogue : les produits d'abord, rien avant eux.
async function Catalog() {
  const [catalog, univers, managedGallery] = await Promise.all([
    getProductPage(new URLSearchParams({ limit: String(PAGE_SIZE) })).catch((error) => {
      console.error("Error fetching home products:", error);
      return null;
    }),
    getVisibleUnivers().catch((error) => {
      console.error("Error fetching visible univers:", error);
      return [];
    }),
    getManagedGallery(),
  ]);
  const galleryMedia = process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview"
    ? completeHomeGallery(managedGallery) : [];

  return (
    <>
      <main className={styles.page}>
        <header className={styles.heading}>
          <h1>Nos produits</h1>
          <p>Commande sur WhatsApp, sans compte · Paiement à la livraison</p>
        </header>
        {catalog?.products.length ? <ProductGrid initialData={catalog} pageSize={PAGE_SIZE} /> : <div className={styles.empty}>
          <h2>Les produits arrivent dans un instant.</h2>
          <p>Actualise la page, ou appelle-nous au <a href={`tel:${PHONE_COMMERCIAL.tel}`}>{PHONE_COMMERCIAL.label}</a>.</p>
        </div>}
      </main>
      <HomeFooter univers={univers} facebookMedia={galleryMedia} galleryLabel="La galerie des soins Yodi-K" />
    </>
  );
}

// Le contenu arrive en flux : isolé dans Suspense, il s'active sans gêner le menu
// (sinon React signale parfois l'erreur 418).
export default function Home() {
  return <Suspense fallback={<main className={styles.page} style={{ minHeight: "100dvh" }} aria-busy="true" />}><Catalog /></Suspense>;
}
