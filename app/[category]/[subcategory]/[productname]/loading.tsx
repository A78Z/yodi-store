import styles from "@/components/ProductDetail.module.css";

export default function ProductLoading() {
  return <main className="page" aria-busy="true"><p role="status" className="sr-only">Chargement du produit</p>
    <div className={styles.product}><div className={styles.photo} /></div>
  </main>;
}
