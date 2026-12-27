"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IProduct } from "@/lib/models/product";
import ProductCard from "./ProductCard";
import styles from "./ProductGrid.module.css";

export type ProductPage = { products: IProduct[]; pagination: { currentPage: number; totalProducts: number; hasNextPage: boolean } };

// Première page rendue par le serveur, la suite au défilement. `query` reprend
// les filtres de la page (rayon, tri, recherche).
export default function ProductGrid({ initialData, query, label = "Produits" }: { initialData: ProductPage; query: string; label?: string }) {
  const [products, setProducts] = useState(initialData.products);
  const [pagination, setPagination] = useState(initialData.pagination);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (busy.current || !pagination.hasNextPage) return;
    busy.current = true;
    setState("loading");
    try {
      const params = new URLSearchParams(query);
      params.set("page", String(pagination.currentPage + 1));
      const response = await fetch(`/api/products?${params}`);
      if (!response.ok) throw new Error("Products request failed");
      const data: ProductPage = await response.json();
      setProducts(previous => {
        const known = new Set(previous.map(product => String(product._id)));
        return [...previous, ...data.products.filter(product => !known.has(String(product._id)))];
      });
      setPagination(data.pagination);
      setState("idle");
    } catch { setState("error"); } finally { busy.current = false; }
  }, [pagination, query]);

  useEffect(() => {
    if (!pagination.hasNextPage || state !== "idle" || !sentinel.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void loadMore(); }, { rootMargin: "500px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [loadMore, pagination.hasNextPage, state]);

  const alone = products.length === 1;
  return <>
    <ul className={styles.grid} data-count={Math.min(products.length, 3)} aria-label={label} aria-busy={state === "loading"}>
      {products.map((product, index) => <li key={String(product._id)}><ProductCard product={product} priority={index < 3} detailed={alone} /></li>)}
    </ul>
    {pagination.hasNextPage && <div ref={sentinel} className={styles.more}>
      {state === "error" && <p role="alert">La suite n’a pas pu être chargée.</p>}
      <button type="button" className="bouton bouton-clair" onClick={() => void loadMore()} disabled={state === "loading"}>{state === "loading" ? "Chargement…" : state === "error" ? "Réessayer" : "Voir plus de produits"}</button>
    </div>}
  </>;
}
