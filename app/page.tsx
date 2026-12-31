import type { Metadata } from "next";
import FilmTitle from "@/components/shop/FilmTitle";
import HowToOrder from "@/components/shop/HowToOrder";
import Notice from "@/components/shop/Notice";
import ProductGrid from "@/components/shop/ProductGrid";
import { getProductPage } from "@/lib/product-query";
import { jsonLd } from "@/lib/seo";
import { PHONE_COMMERCIAL, PHONES, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

const QUERY = "limit=24";
const SHOP = {
  "@context": "https://schema.org", "@type": "Organization", name: "Yodi-K", url: SITE_URL, logo: `${SITE_URL}/logo-yodi-k.png`,
  contactPoint: PHONES.map(phone => ({ "@type": "ContactPoint", telephone: phone.tel, contactType: phone.role === "Commandes" ? "sales" : "customer service", areaServed: phone.country, availableLanguage: "fr" })),
};

// L'accueil EST le catalogue : les produits d'abord, rien avant eux.
export default async function Home() {
  const catalog = await getProductPage(new URLSearchParams(QUERY)).catch(error => {
    console.error("Error fetching home products:", error);
    return null;
  });
  return <main className="page">
    {catalog?.products.length ? <>
      <FilmTitle />
      <ProductGrid initialData={catalog} query={QUERY} />
    </> : <Notice title="Les produits ne s’affichent pas">
      <p>Recharge la page dans un instant, ou commande par téléphone au <a className="lien" href={`tel:${PHONE_COMMERCIAL.tel}`}>{PHONE_COMMERCIAL.label}</a>.</p>
    </Notice>}
    <HowToOrder />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(SHOP) }} />
  </main>;
}
