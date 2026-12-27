"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IProduct } from "@/lib/models/product";
import HomeProductTile from "@/components/home/HomeProductTile";
import styles from "./ProductGrid.module.css";

type Page = { products: IProduct[]; pagination: { currentPage: number; totalProducts: number; hasNextPage: boolean } };

// Tout le catalogue : première page rendue par le serveur, la suite au défilement.
export default function ProductGrid({ initialData, pageSize }: { initialData: Page; pageSize: number }) {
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
      const response = await fetch(`/api/products?page=${pagination.currentPage + 1}&limit=${pageSize}`);
      if (!response.ok) throw new Error("Products request failed");
      const data: Page = await response.json();
      setProducts(previous => {
        const known = new Set(previous.map(product => String(product._id)));
        return [...previous, ...data.products.filter(product => !known.has(String(product._id)))];
      });
      setPagination(data.pagination);
      setState("idle");
    } catch { setState("error"); } finally { busy.current = false; }
  }, [pagination, pageSize]);

  useEffect(() => {
    if (!pagination.hasNextPage || state !== "idle" || !sentinel.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void loadMore(); }, { rootMargin: "500px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [loadMore, pagination.hasNextPage, state]);

  return <>
    <ul className={styles.grid} aria-label="Produits" aria-busy={state === "loading"}>
      {products.map((product, index) => <li key={String(product._id)}><HomeProductTile product={product} priority={index < 4} /></li>)}
    </ul>
    {pagination.hasNextPage && <div ref={sentinel} className={styles.more}>
      {state === "error" && <p role="alert">La suite n’a pas pu être chargée.</p>}
      <button type="button" onClick={() => void loadMore()} disabled={state === "loading"}>{state === "loading" ? "Chargement…" : state === "error" ? "Réessayer" : "Voir plus de produits"}</button>
    </div>}
  </>;
}
