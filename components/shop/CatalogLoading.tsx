import styles from "./CatalogLoading.module.css";

export default function CatalogLoading() {
  return <main className="page" aria-busy="true">
    <p role="status" className="sr-only">Chargement des produits</p>
    <div className={styles.title} /><div className={styles.grid}><span /><span /><span /></div>
  </main>;
}
