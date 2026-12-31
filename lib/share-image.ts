import sharp from "sharp";

// WhatsApp et Facebook vont chercher la photo eux-mêmes et abandonnent les images
// lourdes ou lentes. Format conseillé pour un grand aperçu : 1200 × 630.
export const SHARE_WIDTH = 1200;
export const SHARE_HEIGHT = 630;
const MAX_BYTES = 280_000;

// La photo entière, jamais rognée, posée sur une version floue d'elle-même.
export async function toShareImage(photo: Buffer): Promise<Buffer> {
  const upright = await sharp(photo).rotate().flatten({ background: "#fffcf8" }).toBuffer();
  const [background, product] = await Promise.all([
    sharp(upright).resize(SHARE_WIDTH, SHARE_HEIGHT, { fit: "cover" }).blur(40).modulate({ brightness: 1.05 }).toBuffer(),
    sharp(upright).resize(SHARE_WIDTH, SHARE_HEIGHT, { fit: "inside" }).toBuffer(),
  ]);
  const image = await sharp(background).composite([{ input: product, gravity: "centre" }]).png({ compressionLevel: 1 }).toBuffer();
  const encode = (quality: number) => sharp(image).jpeg({ quality, mozjpeg: true }).toBuffer();
  const light = await encode(82);
  // Photo très détaillée : mieux vaut un peu moins de finesse que pas d'aperçu du tout.
  return light.length <= MAX_BYTES ? light : encode(45);
}
