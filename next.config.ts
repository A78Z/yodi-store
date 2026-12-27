import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  poweredByHeader: false,
  // La commande passe par WhatsApp, sans compte. L'ancienne page app/checkout est
  // conservée mais n'est plus servie. Redirection temporaire : réversible.
  async redirects() {
    return [{ source: "/checkout", destination: "/panier", permanent: false }];
  },
};

export default nextConfig;
