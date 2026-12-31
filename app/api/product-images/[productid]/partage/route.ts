import { connectDB } from "@/lib/db";
import ProductModel from "@/lib/models/product";
import { imageVersion } from "@/lib/product-data";

// Photo allégée pour les aperçus de liens (WhatsApp, Facebook) : voir lib/share-image.ts.
export async function GET(req: Request, { params }: { params: Promise<{ productid: string }> }) {
  const { productid } = await params;
  if (!/^[a-f\d]{24}$/i.test(productid)) return new Response(null, { status: 404 });
  try {
    await connectDB();
    const product = await ProductModel.findById(productid).select("imageUrl updatedAt").lean<{ imageUrl?: string; updatedAt?: Date }>();
    const match = product?.imageUrl?.match(/^data:image\/(?:png|jpeg|webp|avif|gif);base64,([\s\S]+)$/);
    if (!product || !match) return new Response(null, { status: 404 });
    let image: Buffer;
    try {
      const { toShareImage } = await import("@/lib/share-image");
      image = await toShareImage(Buffer.from(match[1], "base64"));
    } catch (error) {
      // Mieux vaut la photo d'origine, plus lourde, que pas de photo du tout.
      console.error("Photo de partage non allégée :", error instanceof Error ? error.message.split("\n")[0] : "erreur inconnue");
      return new Response(null, { status: 307, headers: { Location: `/api/product-images/${productid}${new URL(req.url).search}`, "Cache-Control": "no-store" } });
    }
    // L'adresse contient la version de la photo : une nouvelle photo a une nouvelle adresse.
    const version = imageVersion(product.updatedAt);
    const versionMatches = new URL(req.url).searchParams.get("v") === String(version);
    return new Response(new Uint8Array(image), { headers: {
      "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff",
      "Cache-Control": versionMatches ? "public, max-age=31536000, s-maxage=31536000, immutable" : "public, max-age=0, must-revalidate",
    } });
  } catch (error) {
    console.error("Photo de partage :", error instanceof Error ? error.name : "erreur inconnue");
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
