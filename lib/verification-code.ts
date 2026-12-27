// Codes à 6 chiffres envoyés par email : inscription et mot de passe oublié.
// Toute valeur venant du navigateur est validée ici avant d'être utilisée.
import { randomInt, timingSafeEqual } from "node:crypto";
import VerificationModel from "@/lib/models/verification";

export type CodeType = "registration" | "password_reset";

export const MAX_ATTEMPTS = 5;
export const MAX_CODES = 5;
const WINDOW_MINUTES = 30; // même durée que la suppression automatique du modèle

export const INVALID_CODE = `Code invalide ou expiré. Après ${MAX_ATTEMPTS} essais, demandez un nouveau code.`;
export const TOO_MANY_CODES = `Trop de codes demandés. Réessayez dans ${WINDOW_MINUTES} minutes.`;

export const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
export const isEmail = (value: unknown): value is string => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(value);
export const isCode = (value: unknown): value is string => typeof value === "string" && /^\d{6}$/.test(value);

// Lit le corps JSON sans jamais échouer : un corps illisible devient un objet vide, refusé ensuite par la validation.
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try { return Object(await request.json()); } catch { return {}; }
}

// Crée un code, ou renvoie null si trop de codes ont été demandés. Seul le plus récent est valable.
export async function issueCode(email: string, type: CodeType, minutes: number, userData?: unknown): Promise<string | null> {
  const now = Date.now();
  const recent = await VerificationModel.countDocuments({ email, type, createdAt: { $gt: new Date(now - WINDOW_MINUTES * 60_000) } });
  if (recent >= MAX_CODES) return null;
  const code = String(randomInt(100_000, 1_000_000));
  await VerificationModel.create({ email, type, code, userData, expiresAt: new Date(now + minutes * 60_000) });
  return code;
}

export function latestCode(email: string, type: CodeType) {
  return VerificationModel.findOne({ email, type }).sort({ createdAt: -1, _id: -1 });
}

// Vérifie un code. L'essai est compté AVANT la comparaison, en une seule opération :
// des requêtes simultanées ne peuvent pas dépasser la limite.
export async function checkCode(email: string, type: CodeType, code: string) {
  const latest = await latestCode(email, type);
  if (!latest) return null;
  const verification = await VerificationModel.findOneAndUpdate(
    { _id: latest._id, expiresAt: { $gt: new Date() }, attempts: { $not: { $gte: MAX_ATTEMPTS } } },
    { $inc: { attempts: 1 } });
  if (!verification || !isCode(verification.code)) return null;
  return timingSafeEqual(Buffer.from(verification.code), Buffer.from(code)) ? verification : null;
}

export async function clearCodes(email: string, type: CodeType) {
  await VerificationModel.deleteMany({ email, type });
}
