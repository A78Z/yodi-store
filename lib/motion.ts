// Les deux mouvements de la boutique. Chacun répond à un geste du client et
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

// Le produit ajouté rejoint le panier visible à l'écran.
export function flyToCart(photo: HTMLElement | null): void {
  const cart = [...document.querySelectorAll<HTMLElement>("[data-panier]")].find(element => element.checkVisibility());
  if (!photo || !cart || reduced()) return;
  const from = photo.getBoundingClientRect();
  const to = cart.getBoundingClientRect();
  const size = 96;
  const copy = photo.cloneNode() as HTMLElement;
  copy.removeAttribute("id");
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:fixed;inset:auto;left:${from.left + from.width / 2 - size / 2}px;top:${from.top + from.height / 2 - size / 2}px;width:${size}px;height:${size}px;object-fit:cover;border-radius:22px;z-index:90;pointer-events:none;box-shadow:0 18px 40px #2e1b1440`;
  document.body.append(copy);
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  copy.animate([
    { transform: "translate(0,0) scale(1.5)", opacity: 0 },
    { transform: "translate(0,-14px) scale(1.15)", opacity: 1, offset: 0.22 },
    { transform: `translate(${x}px,${y}px) scale(.22)`, opacity: 0.5 },
  ], { duration: 620, easing: "cubic-bezier(.5,0,.2,1)" }).finished.catch(() => {}).then(() => copy.remove());
}
