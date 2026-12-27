import type { Metadata } from "next";
import Link from "next/link";
import Notice from "@/components/shop/Notice";
import ProductGrid from "@/components/shop/ProductGrid";
import { getProductPage } from "@/lib/product-query";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recherche", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const text = (Array.isArray(q) ? q[0] : q ?? "").trim().slice(0, 80);
  const query = new URLSearchParams({ limit: "24", ...(text && { q: text }) }).toString();
  const data = await getProductPage(new URLSearchParams(query));
  const total = data.pagination.totalProducts;
  if (total === 0) return <main className="page"><Notice title={`Aucun soin pour « ${text} »`}>
    <p>Essaie un mot plus court, comme « huile » ou « barbe ».</p>
    <Link href="/" className="bouton">Voir tous les produits</Link>
  </Notice></main>;
  return <main className="page">
    <h1 className="page-titre" style={{ overflowWrap: "anywhere" }}>{text ? `${total} résultat${total > 1 ? "s" : ""} pour « ${text} »` : "Tous les produits"}</h1>
    <ProductGrid key={query} initialData={data} query={query} label="Produits trouvés" />
  </main>;
}
