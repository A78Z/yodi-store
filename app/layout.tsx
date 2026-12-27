import type { Metadata } from "next";
import {
  DM_Sans,
  Fraunces,
  Geist,
  Geist_Mono,
  Josefin_Sans,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import ShopShell from "@/components/shop/ShopShell";
import { Toaster } from "sonner";
import { ProviderSession } from "@/components/ProviderSession";
import MetaPixel from "@/components/MetaPixel";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import { SITE_URL } from "@/lib/site";
import { getMenuCategories } from "@/lib/menu-categories";

const geistSans = Geist({
  variable: "--font-geist-sans",
  preload: false, // anciens écrans seulement : ne ralentit pas la boutique
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  preload: false, // anciens écrans seulement : ne ralentit pas la boutique
  subsets: ["latin"],
});

const josefinSans = Josefin_Sans({
  variable: "--font-josefin-sans",
  preload: false, // anciens écrans seulement : ne ralentit pas la boutique
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  preload: false, // anciens écrans seulement : ne ralentit pas la boutique
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Refonte — direction A « Terre & Karité » (titres Fraunces, texte DM Sans)
const fraunces = Fraunces({
  variable: "--font-fraunces-serif",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Yodi Cosmetics",
  description:
    "Yodi vend des produits parapharmaceutiques et cosmétiques. Vous trouverez ici toutes sortes de produits cosmétiques à Dakar, Sénégal.",
  icons: {
    icon: "/logo-yodi-k.png",
    apple: "/logo-yodi-k.png",
  },

  alternates: {
    canonical: "/",
  },

  keywords: [
    "yodi",
    "Yodi Cosmetics",
    "yodi parapharmaceutiques",
    "yodi cosmétiques",
    "dakar",
    "sénégal",
    "Tisane Detox",
    "Savon",
    "Tisane Digestive",
    "Baume à Barbe",
    "Cheveux",
    "Huile à Barbe",
  ],

  openGraph: {
    title: "Yodi Cosmetics",
    description:
      "Yodi vend des produits parapharmaceutiques et cosmétiques. Vous trouverez ici toutes sortes de produits cosmétiques à Dakar, Sénégal.",
    url: SITE_URL,
    siteName: "Yodi Cosmetics",
    images: "/logo-yodi-k.png",
    locale: "fr_FR",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Yodi Cosmetics",
    description:
      "Yodi vend des produits parapharmaceutiques et cosmétiques. Vous trouverez ici toutes sortes de produits cosmétiques à Dakar, Sénégal.",
    images: "/logo-yodi-k.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const categories = await getMenuCategories();
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${josefinSans.variable} ${playfairDisplay.variable} ${fraunces.variable} ${dmSans.variable} antialiased`}
      >
        {/* Le fallback noscript du Pixel contient une image : il doit rester
            dans body pour que le navigateur conserve la structure SSR.
            Production uniquement : les essais ne doivent pas fausser les statistiques. */}
        {process.env.VERCEL_ENV === "production" && <MetaPixel />}
        <ProviderSession>
          <Toaster />
          <ShopShell categories={categories}>{children}</ShopShell>
          <ScrollToTopButton />
        </ProviderSession>
      </body>
    </html>
  );
}
