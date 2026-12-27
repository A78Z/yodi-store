import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import ProductCard from "@/components/shop/ProductCard";
import grid from "@/components/shop/ProductGrid.module.css";
import { getProduct } from "@/lib/product-data";
import { getProductPage } from "@/lib/product-query";
import { categoryLabel } from "@/lib/catalog";
import { formatProductName } from "@/lib/format";
import { discountedPrice, productHref } from "@/lib/pricing";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";
const loadProduct = cache(getProduct);
type Props = { params: Promise<{ productname: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await loadProduct((await params).productname);
  if (!product) return { title: "Produit introuvable" };
  return {
    title: formatProductName(product.title),
    description: product.description?.slice(0, 170),
    alternates: { canonical: productHref(product) },
    openGraph: { title: formatProductName(product.title), description: product.description?.slice(0, 170), images: product.imageUrl || "/logo-yodi-k.png", locale: "fr_FR", siteName: "Yodi-K" },
  };
}

// Trois autres soins, ceux du même rayon d'abord.
async function otherProducts(id: string, category: string) {
  const { products } = await getProductPage(new URLSearchParams({ limit: "24" })).catch(() => ({ products: [] }));
  const others = products.filter(product => String(product._id) !== id && product.disponible !== false && product.stock > 0);
  return [...others.filter(product => product.category === category), ...others.filter(product => product.category !== category)].slice(0, 3);
}

export default async function ProductPage({ params }: Props) {
  const { productname } = await params;
  const product = await loadProduct(productname);
  if (!product) notFound();
  const others = await otherProducts(String(product._id), product.category);
  const structured = {
    "@context": "https://schema.org", "@type": "Product", name: formatProductName(product.title), description: product.description,
    image: product.imageUrl ? new URL(product.imageUrl, SITE_URL).href : undefined,
    offers: { "@type": "Offer", url: new URL(productHref(product), SITE_URL).href, priceCurrency: "XOF", price: Math.round(discountedPrice(product.price, product.discount)),
      availability: `https://schema.org/${product.disponible !== false && product.stock > 0 ? "InStock" : "OutOfStock"}` },
  };
  return <main className="page">
    <ProductDetail key={productname} product={product} categoryTitle={categoryLabel(product.category)} />
    {others.length > 0 && <section aria-labelledby="autres-soins" style={{ marginTop: "clamp(56px, 7vw, 112px)" }}>
      <h2 id="autres-soins" style={{ fontSize: "clamp(28px, 3.4vw, 50px)", marginBottom: "clamp(18px, 2.4vw, 32px)" }}>D’autres soins</h2>
      <ul className={grid.grid} data-count={others.length}>{others.map(other => <li key={String(other._id)}><ProductCard product={other} heading="h3" /></li>)}</ul>
    </section>}
    {/* `<` est échappé : un texte de produit ne peut pas fermer la balise script. */}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
  </main>;
}
