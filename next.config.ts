import type { NextConfig } from "next";
import { SITE_URL } from "./lib/site";

// Pages supprimées avec les comptes et le paiement en ligne. Redirections
// temporaires (307) : les navigateurs ne les gardent pas si l'on revient en arrière.
const HOME = ["/connexion", "/inscription", "/login", "/register", "/mot-de-passe-oublie", "/reset-password", "/profile", "/profile/:path*"];

// Ancien domaine : chaque page renvoie vers la même page du nouveau (308), pour
// garder les liens déjà partagés et le référencement. Les API ne sont pas redirigées.
const OLD_HOSTS = ["yodi-k.com", "www.yodi-k.com"];

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // Dossier du projet, dit clairement : dans un worktree, Next.js remonterait au dossier parent.
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  // sharp charge un fichier propre à chaque système, que la compilation ne voit pas :
  // sans cette ligne, la photo de partage marche sur le Mac mais échoue sur Vercel.
  outputFileTracingIncludes: { "/api/product-images/**": ["./node_modules/@img/**/*"] },
  async redirects() {
    return [
      ...OLD_HOSTS.map(value => ({ source: "/:path((?!api/|_next/).*)", has: [{ type: "host" as const, value }], destination: `${SITE_URL}/:path`, permanent: true })),
      ...HOME.map(source => ({ source, destination: "/", permanent: false })),
      { source: "/checkout/:path*", destination: "/panier", permanent: false },
      { source: "/condition-dutilisations", destination: "/conditions-de-vente", permanent: true },
    ];
  },
};

export default nextConfig;
