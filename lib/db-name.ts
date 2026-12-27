// Base réservée aux previews et aux essais : uniquement des produits fictifs.
export const TEST_DATABASE = "yodi_test";

// Une preview Vercel n'utilise JAMAIS la base réelle, même si une variable manque.
// En production, on garde la base indiquée dans l'adresse de connexion.
export function databaseName(vercelEnv = process.env.VERCEL_ENV): string | undefined {
  return vercelEnv === "preview" ? TEST_DATABASE : undefined;
}
