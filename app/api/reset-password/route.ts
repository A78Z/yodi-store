import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import UserModel from "@/lib/models/user";
import { connectDB } from "@/lib/db";
import { INVALID_CODE, checkCode, clearCodes, isCode, isEmail, isText, readBody } from "@/lib/verification-code";

export async function POST(request: NextRequest) {
  try {
    const body = await readBody(request);
    const { email, code, password } = body;

    // Validation : des textes uniquement
    if (!isEmail(email) || !isCode(code) || !isText(password)) {
      return NextResponse.json(
        { message: "Email, code à 6 chiffres et mot de passe requis" },
        { status: 400 }
      );
    }

    // Vérifier le code de récupération
    await connectDB();
    const verification = await checkCode(email, "password_reset", code);

    if (!verification) {
      return NextResponse.json(
        { message: INVALID_CODE },
        { status: 400 }
      );
    }

    // Vérifier si l'utilisateur existe
    const user = await UserModel.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { message: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    // Hasher le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Mettre à jour le mot de passe de l'utilisateur
    await UserModel.updateOne(
      { email },
      { password: hashedPassword }
    );

    // Supprimer le code de récupération utilisé
    await clearCodes(email, "password_reset");

    return NextResponse.json(
      { 
        message: "Mot de passe réinitialisé avec succès"
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur réinitialisation mot de passe:", error);
    return NextResponse.json(
      { message: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
