import { expect, test, type Page } from "@playwright/test";
import { MongoClient } from "mongodb";

const PRODUCT = "https://yodi-k.com";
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
  for (const path of ["/", "/huile", `/huile/huile-barbe/${id(1)}`, "/panier", "/recherche?q=huile", "/categories", "/contact", "/condition-dutilisations", "/mentions-legales"]) {
    await page.goto(path);
    await expect(page.locator('a[href^="/connexion"], a[href^="/profile"], a[href^="/inscription"], a[href^="/checkout"], a[href^="mailto:"], input[type="email"], input[type="password"]')).toHaveCount(0);
    await expect(page.getByText(/Orange Money|Paiement sécurisé|Carte bancaire|Passer à la commande/i)).toHaveCount(0);
  }
});

test("les anciennes adresses mènent à l'accueil ou au panier", async ({ page, request }) => {
  for (const path of ["/connexion", "/inscription", "/mot-de-passe-oublie", "/reset-password", "/profile", "/profile/commandes"]) {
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
  for (const path of ["/", "/categories", "/huile", `/huile/huile-barbe/${id(1)}`, "/panier", "/contact", "/condition-dutilisations", "/mentions-legales", "/inconnu/page/absente/ici"]) {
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
    "Produit : Huile Barbe Démo", "Quantité : 2", "Prix unitaire : 6 800 FCFA",
    "Total : 13 600 FCFA (hors livraison)", "Livraison : à confirmer",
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
    "Produit 1 : Huile Barbe Démo", "Quantité : 1", "Prix unitaire : 6 800 FCFA", "Total produit : 6 800 FCFA",
    `Lien du produit : ${PRODUCT}/huile/huile-barbe/${id(1)}`, "",
    "Produit 2 : Savon Doux Démo", "Quantité : 2", "Prix unitaire : 2 800 FCFA", "Total produit : 5 600 FCFA",
    `Lien du produit : ${PRODUCT}/savon/product/${id(6)}`, "",
    "Total : 12 400 FCFA (hors livraison)", "Livraison : à confirmer", "",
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

test("une page introuvable n'est pas proposée aux moteurs de recherche", async ({ page }) => {
  for (const path of ["/inconnu", "/huile/inconnu", `/huile/huile-barbe/${"b".repeat(24)}`]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"][content="noindex"]').first(), path).toBeAttached();
  }
  await page.goto("/huile");
  await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(0);
});
