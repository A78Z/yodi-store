"use client";

import { useLayoutEffect } from "react";
import { playFilm } from "@/lib/film";
import styles from "./FilmTitle.module.css";

// Traits pleins, d'épaisseur irrégulière comme à la plume, et icônes fines.
const DRAWINGS = {
  cheveux: {
    line: "M2 9C22 4 48 3 74 5c10 1 18 0 24-2 2 0 2 2 0 3-9 3-19 3-29 2C46 6 24 8 4 12c-3 1-4-2-2-3Z",
    icon: <><path d="M7 2c5 4-3 8 1 12 2 2 2 5 0 8" /><path d="M12 2c5 4-3 8 1 12 2 2 2 5 0 8" /><path d="M17 2c5 4-3 8 1 12 2 2 2 5 0 8" /></>,
  },
  barbe: {
    line: "M3 5c18 4 38 4 57 1C74 4 86 3 97 5c2 1 1 3-1 3-11-1-22 0-34 2C42 13 21 13 2 8 0 7 1 5 3 5Z",
    icon: <><path d="M3 4c0 11 3 18 9 18s9-7 9-18c-1 5-3 7-5 7-2 0-2-2-4-2s-2 2-4 2c-2 0-4-2-5-7Z" /><path d="M10 14h4" /></>,
  },
  peau: {
    line: "M2 8C19 3 34 4 47 7c17 4 33 2 49-4 3-1 4 1 2 3-17 8-34 10-53 6C32 9 19 8 4 11 1 12 0 9 2 8Z",
    icon: <><path d="M12 2c4 5 7 9 7 13a7 7 0 0 1-14 0c0-4 3-8 7-13Z" /><path d="M9 15a3 3 0 0 0 3 3" /></>,
  },
};

function Word({ children, care }: { children: string; care?: keyof typeof DRAWINGS }) {
  return <span className={styles.word} data-care={care}>
    <span className={styles.mask}><span className={styles.letters}>{children}</span></span>
    {care && <span className={styles.drawing} aria-hidden="true">
      <svg className={styles.line} viewBox="0 0 100 15" preserveAspectRatio="none"><path d={DRAWINGS[care].line} /></svg>
      <svg className={styles.icon} viewBox="0 0 24 24">{DRAWINGS[care].icon}</svg>
    </span>}
  </span>;
}

// Titre de l'accueil. À la deuxième visite, sans JavaScript ou si le client
// préfère moins d'animations, il s'affiche directement dans son état final.
export default function FilmTitle() {
  useLayoutEffect(playFilm, []);
  return <h1 className={`page-titre ${styles.title}`}>
    <Word>Nos</Word> <Word>soins</Word> <Word care="cheveux">cheveux,</Word> <Word care="barbe">barbe</Word> <Word>et</Word> <Word care="peau">peau</Word>
  </h1>;
}
