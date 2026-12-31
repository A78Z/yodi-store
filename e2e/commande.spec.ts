import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { MongoClient, ObjectId } from "mongodb";

const PRODUCT = "https://yodikstore.com";
const id = (n: number) => String(n).padStart(24, "a");
const nbsp = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");
const mongo = new MongoClient("mongodb://127.0.0.1:3211/");
const requests = () => mongo.db("yodi_e2e_test").collection("whatsapp_requests");
test.afterAll(() => mongo.close());

// Intercepte WhatsApp : aucun message réel n'est envoyé.
async function catchWhatsApp(page: Page) {
  let url = "";
  await page.route("https://wa.me/**", route => { url = route.request().url(); return route.fulfill({ contentType: "text/html", body: "WhatsApp" }); });
  return async () => {
    await page.waitForURL("https://wa.me/**");
    const target = new URL(url);
    expect(target.pathname).toBe("/221780128486");
    return nbsp(target.searchParams.get("text")!);
  };
}

let serial = 0;
function uniquePhone() { // un numéro différent par test, pour retrouver sa demande en base
  const digits = `7${String(Date.now() % 1e6).padStart(6, "0")}${String((test.info().parallelIndex * 10 + serial++) % 100).padStart(2, "0")}`;
  return digits;
}

async function fillAndSend(page: Page, phone: string, address = "Mermoz, Dakar") {
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/email|mot de passe/i)).toHaveCount(0);
  await dialog.getByLabel("Ton numéro").fill(phone);
  await dialog.getByLabel("Adresse ou quartier").fill(address);
  await dialog.getByRole("button", { name: "Continuer" }).click();
  await expect(dialog.getByRole("heading", { name: "Ton récapitulatif" })).toBeVisible();
  await expect(dialog.getByText("À confirmer avec toi")).toBeVisible();
  await dialog.getByRole("button", { name: "Envoyer sur WhatsApp" }).click();
}

test("l'accueil montre les produits et les rayons sans défiler", async ({ page, isMobile }) => {
  await page.goto("/");
  const first = page.getByRole("button", { name: "Commander sur WhatsApp : Huile Barbe Démo" });
  await expect(first).toBeVisible();
  await expect(first).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map(animation => animation.finished))); // cartes posées
  const cards = page.getByRole("list", { name: "Produits" }).getByRole("listitem");
  const [a, b, c] = await Promise.all([0, 1, 2].map(index => cards.nth(index).boundingBox()));
  expect(b!.y).toBe(a!.y);
  if (isMobile) expect(c!.y).toBeGreaterThan(a!.y); // 2 par ligne
  else expect(c!.y).toBe(a!.y);
  const menu = page.getByRole("navigation", { name: "Rayons" }).filter({ visible: true });
  await expect(menu.getByRole("link")).toHaveText(["Tout", "Tisane", "Huile", "Baume", "Savon", /.+/]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("la fiche produit tient sur un très petit téléphone", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/huile/huile-barbe/${id(1)}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("aucun texte coupé, même sur un petit téléphone et avec un panier rempli", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ajouter Huile Barbe Démo au panier" }).click();
  for (const width of isMobile ? [320, 360, 375, 390, 412, 430] : [1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const cut = await page.locator("button, aside, header").evaluateAll(elements => elements
      .filter(element => element.checkVisibility() && element.scrollWidth > element.clientWidth + 1)
      .map(element => element.getAttribute("aria-label") ?? element.textContent));
    expect(cut, `à ${width} px`).toEqual([]);
  }
});

test("le parcours client ne demande ni compte ni paiement en ligne", async ({ page }) => {
  for (const path of ["/", "/huile", `/huile/huile-barbe/${id(1)}`, "/panier", "/recherche?q=huile", "/categories", "/contact", "/conditions-de-vente", "/mentions-legales"]) {
    await page.goto(path);
    await expect(page.locator('a[href^="/connexion"], a[href^="/profile"], a[href^="/inscription"], a[href^="/checkout"], a[href^="mailto:"], input[type="email"], input[type="password"]')).toHaveCount(0);
    await expect(page.getByText(/Orange Money|Paiement sécurisé|Carte bancaire|Passer à la commande/i)).toHaveCount(0);
  }
});

test("les anciennes adresses mènent à l'accueil ou au panier", async ({ page, request }) => {
  for (const path of ["/connexion", "/inscription", "/login", "/register", "/mot-de-passe-oublie", "/reset-password", "/profile", "/profile/commandes"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/");
  }
  await page.goto("/checkout");
  await expect(page).toHaveURL("/panier");
  for (const path of ["auth/session", "register", "verify", "resend-code", "forgot-password", "reset-password", "user", "checkout", "order/last", "notifications/subscribe"]) {
    expect((await request.get(`/api/${path}`)).status(), path).toBe(404);
    expect((await request.post(`/api/${path}`, { data: {} })).status(), path).toBe(404);
  }
});

test("le contact ouvre WhatsApp avec le message du client", async ({ page }) => {
  const message = await catchWhatsApp(page);
  await page.goto("/contact");
  await page.getByRole("button", { name: "Envoyer sur WhatsApp" }).click();
  await expect(page.getByLabel("Ton message")).toBeFocused();
  await page.getByLabel("Ton message").fill("Le baume convient-il aux enfants ?");
  await page.getByLabel("Ton nom, si tu veux").fill("Awa");
  await page.getByRole("button", { name: "Envoyer sur WhatsApp" }).click();
  expect(await message()).toBe("Bonjour Yodi-K,\n\nLe baume convient-il aux enfants ?\n\nAwa");
});

test("la photo touchée ouvre la bonne fiche, sans erreur ni débordement", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("link", { name: /Huile Barbe Démo/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Huile Barbe Démo" })).toBeVisible();
  await page.getByRole("list").getByRole("link", { name: /Prix/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Huile Barbe Démo" })).toHaveCount(0);
  for (const path of ["/", "/categories", "/huile", `/huile/huile-barbe/${id(1)}`, "/panier", "/contact", "/conditions-de-vente", "/mentions-legales", "/inconnu/page/absente/ici"]) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("commande depuis une carte : message exact et demande enregistrée", async ({ page }) => {
  const message = await catchWhatsApp(page);
  const phone = uniquePhone();
  await page.goto("/");
  await page.getByRole("button", { name: "Commander sur WhatsApp : Huile Barbe Démo" }).click();
  await page.getByRole("button", { name: "Augmenter la quantité de la demande" }).click();
  await fillAndSend(page, phone);
  expect(await message()).toBe([
    "Bonjour Yodi-K, je souhaite passer une commande.", "",
    "*Produit : Huile Barbe Démo*", "Quantité : 2", "Prix unitaire : 6 800 FCFA",
    "*Total : 13 600 FCFA (hors livraison)*", "Livraison : à confirmer",
    `Lien du produit : ${PRODUCT}/huile/huile-barbe/${id(1)}`, "",
    `Téléphone du client : +221${phone}`, "Adresse de livraison : Mermoz, Dakar, Sénégal", "",
    "Merci de me confirmer la disponibilité et le montant total avec livraison.",
  ].join("\n"));
  await expect.poll(() => requests().countDocuments({ phone: `+221${phone}` })).toBe(1);
  const saved = await requests().findOne({ phone: `+221${phone}` });
  expect(saved).toMatchObject({ status: "whatsapp_a_confirmer", productsTotal: 13600, shippingCost: null, address: "Mermoz, Dakar" });
  expect(await mongo.db("yodi_e2e_test").collection("orders").countDocuments()).toBe(0); // jamais une vente
});

test("commande depuis une fiche, avec un numéro canadien", async ({ page }) => {
  const message = await catchWhatsApp(page);
  await page.goto(`/huile/huile-barbe/${id(1)}`);
  await page.getByRole("button", { name: "Augmenter la quantité" }).click();
  await page.getByRole("button", { name: "Augmenter la quantité" }).click();
  await page.getByRole("button", { name: "Commander sur WhatsApp : Huile Barbe Démo" }).click();
  await page.getByLabel("Indicatif du téléphone").selectOption("CA");
  await expect(page.getByRole("radio", { name: "Canada" })).toBeChecked();
  await fillAndSend(page, "819 555 0123", "12 rue Principale, Gatineau");
  const text = await message();
  expect(text).toContain("Quantité : 3");
  expect(text).toContain("Total : 20 400 FCFA (hors livraison)");
  expect(text).toContain("Téléphone du client : +18195550123");
  expect(text).toContain("Adresse de livraison : 12 rue Principale, Gatineau, Canada");
});

test("commande d'un panier à plusieurs produits", async ({ page }) => {
  const message = await catchWhatsApp(page);
  const phone = uniquePhone();
  await page.goto("/");
  await page.getByRole("button", { name: "Ajouter Huile Barbe Démo au panier" }).click();
  await page.getByRole("button", { name: "Ajouter Savon Doux Démo au panier" }).click();
  await page.getByRole("link", { name: "Mon panier, 2 articles" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Augmenter la quantité de Savon Doux Démo" }).click();
  await page.getByRole("button", { name: "Commander tout le panier sur WhatsApp" }).click();
  await fillAndSend(page, phone);
  expect(await message()).toBe([
    "Bonjour Yodi-K, je souhaite passer une commande.", "",
    "*Produit 1 : Huile Barbe Démo*", "Quantité : 1", "Prix unitaire : 6 800 FCFA", "Total produit : 6 800 FCFA",
    `Lien du produit : ${PRODUCT}/huile/huile-barbe/${id(1)}`, "",
    "*Produit 2 : Savon Doux Démo*", "Quantité : 2", "Prix unitaire : 2 800 FCFA", "Total produit : 5 600 FCFA",
    `Lien du produit : ${PRODUCT}/savon/product/${id(6)}`, "",
    "*Total : 12 400 FCFA (hors livraison)*", "Livraison : à confirmer", "",
    `Téléphone du client : +221${phone}`, "Adresse de livraison : Mermoz, Dakar, Sénégal", "",
    "Merci de me confirmer la disponibilité et le montant total avec livraison.",
  ].join("\n"));
  await expect.poll(async () => (await requests().findOne({ phone: `+221${phone}` }))?.productsTotal).toBe(12400);
});

test("WhatsApp s'ouvre même si l'enregistrement échoue", async ({ page }) => {
  const message = await catchWhatsApp(page);
  await page.route("**/api/whatsapp-requests", route => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Commander sur WhatsApp : Huile Barbe Démo" }).click();
  await fillAndSend(page, uniquePhone());
  expect(await message()).toContain("Produit : Huile Barbe Démo");
});

test("un ancien prix gardé dans le panier est remis à jour", async ({ page }) => {
  await page.addInitScript(product => localStorage.setItem("cart-storage", JSON.stringify({ version: 1, state: { carts: [product], totalQuantity: 1, selectedCurrency: "XOF", usdRate: 1 } })),
    { id: id(1), title: "Huile Barbe Démo", price: 100, discount: 0, quantity: 1, stock: 5, category: "huile", subCategory: "huile-barbe", imageUrl: "/logo-yodi-k.png" });
  await page.goto("/panier");
  await expect(page.getByText(/6\s800\sFCFA/).first()).toBeVisible();
});

test("numéro ou adresse manquants : erreurs claires, rien n'est envoyé", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Commander sur WhatsApp : Huile Barbe Démo" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveCount(2);
  await expect(page.getByLabel("Ton numéro")).toBeFocused();
});

test("produit épuisé ou à venir : pas de bouton Commander", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Commander sur WhatsApp : (Gommage|Lait)/ })).toHaveCount(0);
  await expect(page.getByText("Épuisé")).toBeVisible();
});

test("l'API refuse les données invalides et les autres sites", async ({ request }) => {
  expect((await request.post("/api/whatsapp-requests", { data: { phone: { $ne: null } } })).status()).toBe(400);
  expect((await request.post("/api/whatsapp-requests", { data: {}, headers: { "sec-fetch-site": "cross-site" } })).status()).toBe(403);
  expect((await request.post("/api/whatsapp-requests", { data: { note: "x".repeat(30_000) } })).status()).toBe(413);
});

test("une page introuvable répond 404, avec la page prévue", async ({ page }) => {
  for (const path of ["/page-inexistante", "/politique-de-confidentialite", "/huile/inconnu", "/a/b/c/d"]) {
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Cette page n’existe pas" }), path).toBeVisible();
    await expect(page.locator('meta[name="robots"][content="noindex"]').first(), path).toBeAttached();
  }
  expect((await page.goto(`/huile/huile-barbe/${"b".repeat(24)}`))!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Ce produit n’est plus en vente" })).toBeVisible();
  await page.goto("/huile");
  await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(0);
});

test("les produits sont dans le HTML du serveur, sans écran de chargement", async ({ request }) => {
  for (const [path, text] of [["/", "Huile Barbe Démo"], ["/categories", "Bain &amp; Corps"], ["/huile", "Huile Barbe Démo"], ["/baume", "Baume Barbe Démo"], ["/bain-corps", "Crème Éclat Démo"], [`/huile/huile-barbe/${id(1)}`, "Huile Barbe Démo"]]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = (await response.text()).replace(/<script[\s\S]*?<\/script>/g, "");
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    expect(main, path).toContain(text);
    expect(html, path).not.toMatch(/Chargement d|<div hidden="" id="S:|<div hidden id="S:/);
  }
});

test("les anciennes conditions de vente redirigent pour de bon", async ({ request }) => {
  const response = await request.get("/condition-dutilisations", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe("/conditions-de-vente");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/conditions-de-vente<");
  expect(sitemap).not.toContain("condition-dutilisations");
  const terms = await (await request.get("/conditions-de-vente")).text();
  expect(terms).not.toMatch(/yodi-store\b(?!")|maquillage|parfum|intime/i);
});

const cartLine = (n: number, title: string, quantity: number) => ({ id: id(n), title, price: 8000, discount: 15, quantity, stock: 20, category: "huile", subCategory: "huile-barbe", imageUrl: "/gallery/refonte/soin-01.jpg" });
const fillCart = (page: Page) => page.addInitScript(carts => localStorage.setItem("cart-storage", JSON.stringify({ version: 1, state: { carts, totalQuantity: carts.length, selectedCurrency: "XOF", usdRate: 1 } })),
  [cartLine(1, "Huile de Barbe", 2), cartLine(4, "Baume Volume Capillaire Intensément Nourrissant aux Beurres Végétaux", 12), cartLine(6, "Savon", 1)]);

test("le panier reste lisible à toutes les largeurs", async ({ page, isMobile }) => {
  await fillCart(page);
  await page.goto("/panier");
  await expect(page.getByRole("heading", { level: 2, name: "Huile de Barbe" })).toBeVisible();
  for (const width of isMobile ? [320, 375, 430] : [768, 1024, 1100, 1200, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const problems = await page.locator("main").evaluate(main => {
      const found: string[] = [];
      const box = (element: Element) => { const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect(); };
      const summary = main.querySelector("section")!.getBoundingClientRect();
      for (const item of main.querySelectorAll("ul > li")) {
        const name = item.querySelector("h2 a")!;
        // Aucun mot coupé : chaque mot tient sur une seule ligne.
        const text = name.firstChild as Text;
        for (const word of text.data.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(text, word.index!); range.setEnd(text, word.index! + word[0].length);
          if (range.getClientRects().length > 1) found.push(`mot coupé : ${word[0]}`);
        }
        const total = box(item.querySelector("strong")!);
        const title = box(name);
        const crosses = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        if (crosses(total, summary)) found.push("le prix chevauche le résumé");
        if (crosses(total, title)) found.push("le prix chevauche le nom");
      }
      if (document.documentElement.scrollWidth > innerWidth) found.push("débordement");
      return found;
    });
    expect(problems, `à ${width} px`).toEqual([]);
  }
});

test("le résumé du panier montre sous-total, remise puis total", async ({ page }) => {
  await fillCart(page);
  await page.goto("/panier");
  const summary = page.getByRole("region", { name: "Total de la commande" });
  await expect(summary.locator("dt")).toHaveText(["Sous-total", "Remise", "Livraison", "Total"]);
  // Prix relus en base : 2 × 8 000 (−15 %) + 12 × 7 000 (−10 %) + 1 × 3 500 (−20 %).
  await expect(summary.locator("dd")).toHaveText([/^103\s500\sFCFA$/, /^−11\s500\sFCFA$/, "À confirmer sur WhatsApp", /^92\s000\sFCFA$/]);
});

test("le pied de page donne les rayons, l'aide et les trois numéros", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ajouter Huile Barbe Démo au panier" }).click();
  const footer = page.getByRole("contentinfo");
  // Chaque bloc apparaît quand on arrive dessus : aucun ne doit rester caché.
  for (const block of await footer.locator(":scope > *").all()) {
    await block.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(block).toHaveAttribute("data-reveal", "shown");
  }
  await expect(footer.getByRole("heading", { name: "Une question sur un soin ?" })).toBeVisible();
  // Les rayons viennent des produits en vente : mêmes liens que le menu, aucun rayon vide.
  const { categories } = await (await page.request.get("/api/categories")).json();
  await expect(footer.getByRole("navigation", { name: "Boutique" }).getByRole("link")).toHaveText(["Tout", ...categories.map((category: { title: string }) => category.title)]);
  await expect(footer.getByRole("navigation", { name: "Aide" }).getByRole("link")).toHaveText(["Contact", "Conditions de vente", "Mentions légales"]);
  await expect(footer.getByRole("link", { name: "Écrire sur WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/221780128486/);
  await footer.evaluate(element => Promise.allSettled(element.getAnimations({ subtree: true }).map(animation => animation.finished))); // blocs posés
  const phones = footer.locator('a[href^="tel:"]');
  await expect(phones).toHaveText([/Commandes.*\+221 78 012 84 86/, /Service client.*\+221 78 968 96 98/, /Canada.*\+1 819 290 8365/]);
  for (const width of isMobile ? [320, 375, 430] : [1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const cards = await phones.evaluateAll(links => links.map(link => {
      const card = link.getBoundingClientRect(), number = link.querySelector("strong")!;
      const range = document.createRange(); range.selectNodeContents(number);
      return { top: Math.round(card.top), width: Math.round(card.width), fits: range.getBoundingClientRect().right < card.right - 8 };
    }));
    expect(cards.every(card => card.fits), `numéros entiers à ${width} px`).toBe(true);
    expect(Math.max(...cards.map(card => card.width)) - Math.min(...cards.map(card => card.width)), `cartes égales à ${width} px`).toBeLessThanOrEqual(1);
    expect(new Set(cards.map(card => card.top)).size, `cartes à ${width} px`).toBe(isMobile ? 3 : 1);
    const tops = await footer.locator("h3").evaluateAll(titles => titles.map(title => Math.round(title.getBoundingClientRect().top)));
    expect(new Set(tops).size, `Boutique et Aide côte à côte à ${width} px`).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `débordement à ${width} px`).toBeLessThanOrEqual(0);
  }
  if (isMobile) await page.setViewportSize({ width: 375, height: 667 });
  // Partage : WhatsApp s'ouvre sans destinataire, avec l'adresse du vrai site.
  const share = new URL((await footer.getByRole("link", { name: "Partager la boutique" }).getAttribute("href"))!);
  expect(share.origin + share.pathname).toBe("https://wa.me/");
  expect(share.searchParams.get("text")).toMatch(/ : https:\/\/yodikstore\.com$/);
  await footer.getByRole("button", { name: "Retour en haut" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  if (!isMobile) return;
  // La barre du panier laisse voir la dernière ligne de la page.
  const bar = page.getByRole("link", { name: /Voir le panier/ });
  await expect(bar).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  const last = (await footer.getByText(/^©/).boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual((await bar.boundingBox())!.y);
});

test("les deux prix d'une carte restent sur la même ligne", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const width of isMobile ? [320, 360, 375, 430] : [1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const currency of ["FCFA", "USD"]) {
      await page.getByRole("button", { name: currency, exact: true }).filter({ visible: true }).click();
      const broken = await page.locator("article").evaluateAll(cards => cards.flatMap(card => {
        const now = card.querySelector("p strong")!, before = card.querySelector("p s");
        if (!before) return [];
        const a = now.getBoundingClientRect(), b = before.getBoundingClientRect();
        return b.top < a.bottom && b.left >= a.right && b.right <= card.getBoundingClientRect().right + 1 ? [] : [card.querySelector("h2")!.textContent];
      }));
      expect(broken, `à ${width} px en ${currency}`).toEqual([]);
    }
  }
});

test("le titre joue son film une seule fois, sans bloquer la boutique", async ({ page }) => {
  await page.goto("/", { waitUntil: "commit" });
  const root = page.locator("html"), title = page.getByRole("heading", { level: 1 });
  await expect(root).toHaveAttribute("data-film", "");
  await expect(title).toHaveText("Nos soins cheveux, barbe et peau");
  const height = (await title.boundingBox())!.height;
  // Le film tourne encore : on peut déjà commander.
  await page.getByRole("button", { name: "Commander sur WhatsApp : Huile Barbe Démo" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(root).not.toHaveAttribute("data-film", "", { timeout: 6000 });
  expect((await title.boundingBox())!.height).toBe(height);
  await page.reload();
  await expect(title).toBeVisible();
  await expect(root).not.toHaveAttribute("data-film", "");
});

test("moins d'animations demandé : tout est posé tout de suite", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Ajouter Huile Barbe Démo au panier" }).click();
  await expect(page.locator("[data-panier]").filter({ visible: true })).toContainText("1");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.locator("[data-reveal=waiting]")).toHaveCount(0);
});

test("les cartes plus bas apparaissent au défilement", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("list", { name: "Produits" }).getByRole("listitem");
  await expect(cards.last()).toHaveAttribute("data-reveal", "waiting");
  await expect(cards.first()).not.toHaveAttribute("data-reveal", /./); // visible d'emblée
  for (const card of await cards.all()) {
    await card.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(card).toHaveCSS("opacity", "1");
  }
});

test("le produit vole jusqu'au panier, qui met son compteur à jour à l'arrivée", async ({ page, isMobile }) => {
  await page.goto("/");
  const add = page.getByRole("button", { name: "Ajouter Huile Barbe Démo au panier" });
  const cart = page.locator("[data-panier]").filter({ visible: true }), flying = page.locator("body > img[aria-hidden]");
  await add.click();
  if (!isMobile) expect(await cart.textContent()).not.toContain("1"); // pas de compteur avant l'arrivée
  await expect(flying).toHaveCount(0);
  await expect(cart).toContainText("1");
  await add.click();
  await expect(flying).toHaveCount(1);
  expect(await cart.textContent()).not.toContain("2");
  await expect(flying).toHaveCount(0);
  await expect(cart).toContainText("2");
});

test("la barre dorée glisse d'un rayon à l'autre", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const original = Element.prototype.animate, seen: string[] = [];
    Object.assign(window, { seen });
    Element.prototype.animate = function (frames, options) {
      if (typeof options === "object" && options.pseudoElement) seen.push(`${this.textContent} ${(frames as Keyframe[])[0].transform}`);
      return original.call(this, frames, options);
    };
  });
  const menu = page.getByRole("navigation", { name: "Rayons" }).filter({ visible: true });
  await menu.getByRole("link", { name: "Huile" }).click();
  await expect(menu.getByRole("link", { name: "Huile" })).toHaveAttribute("aria-current", "page");
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).toHaveLength(1); // seul le menu visible bouge
  expect(seen[0]).toMatch(/^Huile translate\(-?\d+px, ?-?\d+px\) scaleX/);
});

test("Google reçoit toutes les fiches en vente, avec des descriptions propres à chaque page", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${PRODUCT}/huile/huile-barbe/${id(1)}</loc>`);
  expect(sitemap).toContain(`<loc>${PRODUCT}/savon/product/${id(6)}</loc>`);
  expect(sitemap).not.toContain(id(10)); // pas encore en vente
  const descriptions = await Promise.all(["/", "/huile", "/baume", `/huile/huile-barbe/${id(1)}`, `/savon/product/${id(6)}`].map(async path =>
    (await (await request.get(path)).text()).match(/<meta name="description" content="([^"]+)"/)![1]));
  expect(new Set(descriptions).size).toBe(descriptions.length);
});

test("un lien partagé montre la photo et le nom du produit, et la photo de partage refuse les adresses fausses", async ({ request }) => {
  const html = await (await request.get(`/huile/huile-barbe/${id(1)}`)).text();
  for (const name of ['property="og:image"', 'name="twitter:image"']) expect(html).toContain(`<meta ${name} content="${PRODUCT}/gallery/refonte/soin-01.jpg"`);
  expect(html).toContain('<meta property="og:title" content="Huile Barbe Démo"');
  for (const wrong of ["inconnu", "b".repeat(24), id(1)]) expect((await request.get(`/api/product-images/${wrong}/partage`)).status(), wrong).toBe(404);
});

test("les photos enregistrées en base restent en mémoire un an, et celle de partage est légère", async ({ request }) => {
  const products = mongo.db("yodi_e2e_test").collection("products");
  const _id = new ObjectId(), photo = readFileSync("public/gallery/refonte/soin-01.jpg");
  // Rayon à part, pas en vente : invisible pour les autres tests. Millisecondes exprès, elles étaient perdues.
  await products.insertOne({ _id, title: "Essai Photo", category: "essai", price: 1000, stock: 1, disponible: false, description: "Essai.",
    imageUrl: `data:image/jpeg;base64,${photo.toString("base64")}`, createdAt: new Date(0), updatedAt: new Date("2026-01-02T03:04:05.678Z") });
  try {
    const html = await (await request.get(`/essai/product/${_id}`)).text();
    const share = html.match(/property="og:image" content="https:\/\/yodikstore\.com([^"]+)"/)![1];
    expect(share).toContain(`/api/product-images/${_id}/partage?v=`);
    for (const url of [share, share.replace("/partage", "")]) {
      const response = await request.get(url);
      expect(response.status(), url).toBe(200);
      expect(response.headers()["cache-control"], url).toContain("immutable");
    }
    const image = await request.get(share);
    expect(image.headers()["content-type"]).toBe("image/jpeg");
    expect((await image.body()).length).toBeLessThan(300_000);
  } finally { await products.deleteOne({ _id }); }
});
