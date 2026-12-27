import type { Metadata } from "next";
import { PHONES } from "@/lib/site";
import Flag from "@/components/home/Flag";
import ContactForm from "./ContactForm";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: "Écris à Yodi-K sur WhatsApp ou appelle-nous au Sénégal et au Canada.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <main className="page">
    <h1 className="page-titre">Parle-nous sur WhatsApp</h1>
    <div className={styles.layout}>
      <ContactForm />
      <section aria-labelledby="appeler">
        <h2 id="appeler" className={styles.subtitle}>Ou appelle-nous</h2>
        <ul className={styles.phones}>
          {PHONES.map(phone => <li key={phone.tel}><a href={`tel:${phone.tel}`}><strong>{phone.label}</strong><span><Flag country={phone.country} />{phone.role}</span></a></li>)}
        </ul>
      </section>
    </div>
  </main>;
}
