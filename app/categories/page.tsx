import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import CatalogLoading from "@/components/shop/CatalogLoading";
import Notice from "@/components/shop/Notice";
import { getVisibleUnivers } from "@/lib/catalog";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Rayons",
  description: "Tous les rayons de la boutique Yodi-K : huiles, baumes et soins du corps.",
  alternates: { canonical: "/categories" },
};

async function Departments() {
  const univers = await getVisibleUnivers().catch(error => {
    console.error("Error fetching visible categories:", error);
    return [];
  });
  if (!univers.length) return <main className="page"><Notice title="Les rayons ne s’affichent pas">
    <p>Recharge la page dans un instant.</p><Link href="/" className="bouton">Voir tous les produits</Link>
  </Notice></main>;
  return <main className="page">
    <h1 className="page-titre">Rayons</h1>
    <ul className={styles.grid}>
      {univers.map((department, index) => <li key={department.slug}><Link href={`/${department.slug}`}>
        <span className={styles.visual}>{department.imageUrl && department.imageUrl !== "/logo-yodi-k.png" && <Image src={department.imageUrl} alt="" fill priority={index < 2} sizes="(max-width: 760px) 92vw, 34vw" />}</span>
        <h2>{department.title}</h2>
        <p>{department.productCount} produit{department.productCount > 1 ? "s" : ""}</p>
      </Link></li>)}
    </ul>
  </main>;
}

export default function CategoriesPage() {
  return <Suspense fallback={<CatalogLoading />}><Departments /></Suspense>;
}
