import test from "node:test";
import assert from "node:assert/strict";
import { MESSAGE_MAX, contactHref } from "../lib/contact-message.ts";
import { PHONES, WHATSAPP } from "../lib/site.ts";

test("le message de contact part vers le numéro des commandes, texte protégé", () => {
  const url = new URL(contactHref(" Awa ", " Bonjour & merci ? #1 "));
  assert.equal(url.origin + url.pathname, "https://wa.me/221780128486");
  assert.equal(url.searchParams.get("text"), "Bonjour Yodi-K,\n\nBonjour & merci ? #1\n\nAwa");
  assert.equal(url.hash, "");
});

test("un message vide est refusé, un message trop long est coupé", () => {
  assert.equal(contactHref("Awa", "  "), null);
  assert.ok(new URL(contactHref("", "a".repeat(5000))).searchParams.get("text").length <= MESSAGE_MAX + 20);
});

test("les trois numéros de la boutique restent présents", () => {
  assert.deepEqual(PHONES.map(phone => phone.tel), ["+221780128486", "+221789689698", "+18192908365"]);
  assert.equal(WHATSAPP, "221780128486");
});
