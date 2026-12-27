"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import styles from "./ShopShell.module.css";

export default function ShopSearch({ id }: { id: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    if (value) router.push(`/recherche?q=${encodeURIComponent(value)}`);
  };
  return <form role="search" className={styles.search} onSubmit={submit}>
    <label htmlFor={id} className="sr-only">Rechercher un produit</label>
    <input id={id} type="search" enterKeyHint="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Rechercher un soin" />
    <button type="submit" aria-label="Lancer la recherche"><Search size={20} aria-hidden="true" /></button>
  </form>;
}
