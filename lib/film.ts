// Le « film » du titre d'accueil : une seule fois par visite (= par onglet).
// L'attribut data-film sur <html> lance les animations de FilmTitle.module.css.
const KEY = "yodi-film";
const DURATION = 3400;

// Exécuté avant le premier affichage : le titre s'anime sans attendre React,
// donc sans clignoter, même avec une connexion lente.
export const FILM_SCRIPT = `try{if(location.pathname==="/"&&!sessionStorage.getItem("${KEY}")){sessionStorage.setItem("${KEY}","1");document.documentElement.dataset.film=""}}catch(e){}`;

export function playFilm(): void {
  const root = document.documentElement;
  try {
    // Arrivée depuis une autre page du site : le script ci-dessus n'a rien lancé.
    if (!sessionStorage.getItem(KEY)) {
      sessionStorage.setItem(KEY, "1");
      root.dataset.film = "";
    }
  } catch { /* Stockage refusé : le titre reste simplement fixe. */ }
  // Retiré à la fin, pour que le film ne reparte pas au retour sur l'accueil.
  if (root.dataset.film != null) setTimeout(() => { delete root.dataset.film; }, DURATION);
}
