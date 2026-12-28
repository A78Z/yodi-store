import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import ShopShell from "@/components/shop/ShopShell";
import MetaPixel from "@/components/MetaPixel";
import { SITE_URL } from "@/lib/site";
import { FILM_SCRIPT } from "@/lib/film";
import { getMenuCategories } from "@/lib/menu-categories";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });

const title = "Yodi-K, soins pour les cheveux, la barbe et la peau";
const description = "Huiles, baumes et soins du corps Yodi-K. Commande sur WhatsApp, paiement à la livraison, au Sénégal et au Canada.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s | Yodi-K" },
  description,
  icons: { icon: "/logo-yodi-k.png", apple: "/logo-yodi-k.png" },
  openGraph: { title, description, url: SITE_URL, siteName: "Yodi-K", images: "/gallery/refonte/soin-05.jpg", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images: "/gallery/refonte/soin-05.jpg" },
};

export const viewport: Viewport = { themeColor: "#fffcf8" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const categories = await getMenuCategories();
  return (
    // suppressHydrationWarning : le script ci-dessous ajoute data-film sur <html>.
    <html lang="fr" className={`${fraunces.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: FILM_SCRIPT }} />
        {/* Production uniquement : les essais ne doivent pas fausser les statistiques. */}
        {process.env.VERCEL_ENV === "production" && <MetaPixel />}
        <ShopShell categories={categories}>{children}</ShopShell>
      </body>
    </html>
  );
}
