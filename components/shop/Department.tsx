import Link from "next/link";
import type { SousCategorieAffichee } from "@/lib/catalog";
import ProductGrid, { type ProductPage } from "./ProductGrid";
import styles from "./Department.module.css";

const SORTS = [["newest", "Nouveautés"], ["price-asc", "Prix croissant"], ["price-desc", "Prix décroissant"]] as const;
export const isSort = (value?: string) => SORTS.some(([key]) => key === value);

// Page d'un rayon. Les filtres n'apparaissent que s'ils servent à quelque chose.
export default function Department({ category, title, data, query, subcategories, selected, sort }: {
  category: string; title: string; data: ProductPage; query: string;
  subcategories: SousCategorieAffichee[]; selected: string | null; sort: string;
}) {
  const href = (sub: string | null, order: string) => {
    const params = new URLSearchParams();
    if (sub) params.set("soin", sub);
    if (order !== "newest") params.set("tri", order);
    return `/${category}${params.size ? `?${params}` : ""}`;
  };
  const showTypes = subcategories.length > 1;
  const showSort = data.pagination.totalProducts > 3;
  return <main className="page">
    <h1 className="page-titre">{title}</h1>
    {(showTypes || showSort) && <div className={styles.filters}>
      {showTypes && <nav aria-label="Type de soin">
        <Link href={href(null, sort)} aria-current={!selected || undefined}>Tous</Link>
        {subcategories.map(sub => <Link key={sub.slug} href={href(sub.slug, sort)} aria-current={sub.slug === selected || undefined}>{sub.title}</Link>)}
      </nav>}
      {showSort && <nav aria-label="Trier les produits">
        {SORTS.map(([key, label]) => <Link key={key} href={href(selected, key)} scroll={false} aria-current={key === sort || undefined}>{label}</Link>)}
      </nav>}
    </div>}
    <ProductGrid key={query} initialData={data} query={query} />
  </main>;
}
