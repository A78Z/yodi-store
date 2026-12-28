// Les produits fictifs (scripts/db/test-products.mjs) finissent tous par « Démo ».
// Ils ne vivent que dans yodi_test. Deuxième barrière : si l'un d'eux arrivait
// quand même dans la vraie base, la production ne l'afficherait ni ne le vendrait.
export const HIDE_DEMO = { title: { $not: /d[ée]mo\s*$/i } };

export const demoHidden = (vercelEnv = process.env.VERCEL_ENV): boolean => vercelEnv === "production";
