import type { NextConfig } from "next";

// Pages supprimées avec les comptes et le paiement en ligne. Redirections
// temporaires (307) : les navigateurs ne les gardent pas si l'on revient en arrière.
const HOME = ["/connexion", "/inscription", "/login", "/register", "/mot-de-passe-oublie", "/reset-password", "/profile", "/profile/:path*"];

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // Dossier du projet, dit clairement : dans un worktree, Next.js remonterait au dossier parent.
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  async redirects() {
    return [
      ...HOME.map(source => ({ source, destination: "/", permanent: false })),
      { source: "/checkout/:path*", destination: "/panier", permanent: false },
      { source: "/condition-dutilisations", destination: "/conditions-de-vente", permanent: true },
    ];
  },
};

export default nextConfig;
