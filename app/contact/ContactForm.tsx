"use client";

import { useRef, useState, type FormEvent } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { MESSAGE_MAX, NAME_MAX, contactHref } from "@/lib/contact-message";
import styles from "./page.module.css";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const href = contactHref(name, message);
    setError(!href);
    if (href) window.location.assign(href);
    else field.current?.focus();
  };
  return <form className={styles.form} onSubmit={submit} noValidate>
    <div className="champ">
      <label htmlFor="contact-message">Ton message</label>
      <textarea ref={field} id="contact-message" rows={5} maxLength={MESSAGE_MAX} required value={message} onChange={event => setMessage(event.target.value)}
        aria-invalid={error || undefined} aria-describedby={error ? "contact-erreur" : undefined} />
      {error && <p id="contact-erreur" role="alert" className={styles.error}>Écris ton message avant de continuer.</p>}
    </div>
    <div className="champ">
      <label htmlFor="contact-nom">Ton nom, si tu veux</label>
      <input id="contact-nom" autoComplete="name" maxLength={NAME_MAX} value={name} onChange={event => setName(event.target.value)} />
    </div>
    <button type="submit" className="bouton"><FaWhatsapp size={20} aria-hidden="true" />Envoyer sur WhatsApp</button>
  </form>;
}
