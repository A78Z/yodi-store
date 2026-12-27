import type { ReactNode } from "react";
import Image from "next/image";
import styles from "./Notice.module.css";

// Page vide, introuvable ou en panne : dire ce qui se passe et quoi faire ensuite.
export default function Notice({ title, children, photo = "/gallery/refonte/soin-01.jpg" }: { title: string; children: ReactNode; photo?: string }) {
  return <section className={styles.notice}>
    <div className={styles.text}><h1>{title}</h1>{children}</div>
    <div className={styles.photo}><Image src={photo} alt="" fill priority sizes="(max-width: 760px) 92vw, 40vw" /></div>
  </section>;
}
