import Link from "next/link";
import { getProductPage } from "@/lib/product-query";
import ProductGrid from "./ProductGrid";

const QUERY = "limit=24";

// Rayon connu mais encore vide : on montre ce qui existe plutôt qu'une page vide.
export default async function EmptyDepartment({ title }: { title: string }) {
  const data = await getProductPage(new URLSearchParams(QUERY));
  return <main className="page">
    <h1 className="page-titre">{title}</h1>
    <p style={{ margin: "-8px 0 32px", maxWidth: "60ch" }}>Ce rayon n’a pas encore de produit. Voici les soins disponibles, à retrouver aussi dans <Link href="/" className="lien">toute la boutique</Link>.</p>
    <ProductGrid initialData={data} query={QUERY} />
  </main>;
}
