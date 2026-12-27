import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ProductModel from "@/lib/models/product";
import WhatsAppRequestModel from "@/lib/models/whatsappRequest";
import { MAX_REQUEST_BYTES, buildWhatsAppRequest, parseWhatsAppRequest } from "@/lib/whatsapp-request";

const HOUR = 60 * 60 * 1000;
const MAX_PER_PHONE = 10; // demandes par heure pour un même numéro
const MAX_PER_HOUR = 300; // plafond global : protège la base contre un robot

const refuse = (status: number) => NextResponse.json({ saved: false }, { status });

// Accessible sans compte. Un refus ici n'empêche jamais WhatsApp de s'ouvrir.
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return refuse(403);
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) return refuse(413);
  try {
    const raw = await request.text();
    if (raw.length > MAX_REQUEST_BYTES) return refuse(413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return refuse(400); }
    const input = parseWhatsAppRequest(body);
    if (!input) return refuse(400);

    await connectDB();
    const since = { $gte: new Date(Date.now() - HOUR) };
    const [products, byPhone, overall] = await Promise.all([
      ProductModel.find({ _id: { $in: input.items.map(item => item.id) } })
        .select("title price discount").lean<{ _id: unknown; title: string; price: number; discount?: number }[]>(),
      WhatsAppRequestModel.countDocuments({ phone: input.phone, createdAt: since }),
      WhatsAppRequestModel.countDocuments({ createdAt: since }),
    ]);
    if (byPhone >= MAX_PER_PHONE || overall >= MAX_PER_HOUR) return refuse(429);
    const document = buildWhatsAppRequest(input, products);
    if (!document) return refuse(400);
    const { _id, ...values } = document;
    await WhatsAppRequestModel.updateOne({ _id }, { $setOnInsert: values }, { upsert: true });
    return NextResponse.json({ saved: true }, { status: 201 });
  } catch (error) {
    // Pas de coordonnées client dans les journaux.
    console.error("Demande WhatsApp non enregistrée :", error instanceof Error ? error.name : "erreur inconnue");
    return refuse(500);
  }
}
