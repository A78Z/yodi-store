// Les mouvements de la boutique. Chacun répond à un geste du client et
// s'efface si le téléphone demande moins d'animations.
const PHOTO = "photo-produit";
let arrived: (() => void) | null = null;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// La photo touchée grandit jusqu'à sa place dans la fiche produit.
// Renvoie false si le navigateur ne sait pas le faire : le lien suit alors son cours normal.
export function openWithPhoto(photo: HTMLElement | null, navigate: () => void): boolean {
  if (!photo || typeof document.startViewTransition !== "function" || reduced()) return false;
  // Un seul élément peut porter le nom : celui de la fiche ouverte le cède.
  document.querySelectorAll<HTMLElement>("[data-photo-fiche]").forEach(element => { element.style.viewTransitionName = "none"; });
  photo.style.viewTransitionName = PHOTO;
  const transition = document.startViewTransition(() => new Promise<void>(resolve => {
    arrived = resolve;
    window.setTimeout(resolve, 900); // réseau lent : on n'attend jamais plus
    navigate();
  }));
  transition.ready.catch(() => {});
  void transition.finished.catch(() => {}).then(() => { photo.style.viewTransitionName = ""; });
  return true;
}

// Appelé par la fiche dès que sa photo est prête.
export function photoArrived(): void {
  arrived?.();
  arrived = null;
}

const FLIGHT = 720;
let landing = 0;

// Temps restant avant que la dernière miniature touche le panier (0 = aucune en vol).
export const flightRemaining = (): number => Math.max(0, landing - performance.now());

// Une miniature du produit vole jusqu'au panier visible à l'écran, qui rebondit.
export function flyToCart(photo: HTMLElement | null): void {
  const cart = [...document.querySelectorAll<HTMLElement>("[data-panier]")].find(element => element.checkVisibility());
  if (!photo || !cart || reduced()) return;
  const from = photo.getBoundingClientRect();
  const to = cart.getBoundingClientRect();
  const size = 96;
  const copy = photo.cloneNode() as HTMLElement;
  copy.removeAttribute("id");
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:fixed;inset:auto;left:${from.left + from.width / 2 - size / 2}px;top:${from.top + from.height / 2 - size / 2}px;width:${size}px;height:${size}px;object-fit:cover;border-radius:22px;z-index:90;pointer-events:none;box-shadow:0 18px 40px #2e1b1440;will-change:transform,opacity`;
  document.body.append(copy);
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  // Premier ajout sur téléphone : la barre du panier est encore sous l'écran, on vise sa place finale.
  const y = Math.min(to.top + to.height / 2, innerHeight - to.height / 2 - 12) - (from.top + from.height / 2);
  landing = performance.now() + FLIGHT;
  copy.animate([
    { transform: "translate(0,0) scale(1.5)", opacity: 0, easing: "ease-out" },
    { transform: "translate(0,-18px) scale(1.15)", opacity: 1, offset: 0.2, easing: "cubic-bezier(.45,0,.7,.6)" },
    { transform: `translate(${x * 0.55}px,${y * 0.45 - 50}px) scale(.7)`, opacity: 1, offset: 0.62, easing: "cubic-bezier(.3,.4,.6,1)" },
    { transform: `translate(${x}px,${y}px) scale(.24)`, opacity: 0.6 },
  ], { duration: FLIGHT }).finished.catch(() => {}).then(() => {
    copy.remove();
    cart.animate([{ scale: 1 }, { scale: 1.07, offset: 0.3 }, { scale: 0.97, offset: 0.6 }, { scale: 1 }], { duration: 420, easing: "ease-out" });
  });
}

// La barre dorée du menu part du rayon quitté et glisse jusqu'au rayon ouvert.
// Elle est dessinée par le CSS sous le lien actif (::before) : on n'anime que le trajet.
export function slideBar(from: HTMLElement, to: HTMLElement): void {
  if (reduced() || !to.checkVisibility()) return;
  const x = from.offsetLeft - to.offsetLeft;
  const y = from.offsetTop - to.offsetTop;
  // Menu horizontal : la barre prend aussi la largeur du mot. Menu vertical : sa hauteur ne change pas.
  const stretch = y === 0 ? from.offsetWidth / to.offsetWidth : 1;
  to.animate([{ transform: `translate(${x}px,${y}px) scaleX(${stretch})` }, { transform: "none" }],
    { duration: 460, easing: "cubic-bezier(.3,.8,.25,1)", pseudoElement: "::before" });
}
