import { NextRequest, NextResponse } from "next/server";
import UserModel from "@/lib/models/user";
import { connectDB } from "@/lib/db";
import { INVALID_CODE, checkCode, clearCodes, isCode, isEmail, readBody } from "@/lib/verification-code";

export async function POST(request: NextRequest) {
  try {
    const body = await readBody(request);
    const { email, code } = body;

    // Validation : des textes uniquement
    if (!isEmail(email) || !isCode(code)) {
      return NextResponse.json(
        { message: "Email et code à 6 chiffres requis" },
        { status: 400 }
      );
    }

    // Vérifier le code de vérification
    await connectDB();
    const verification = await checkCode(email, "registration", code);

    if (!verification) {
      return NextResponse.json(
        { message: INVALID_CODE },
        { status: 400 }
      );
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      // Supprimer le code de vérification utilisé
      await clearCodes(email, "registration");
      return NextResponse.json(
        { message: "Ce compte est déjà vérifié" },
        { status: 400 }
      );
    }

    // Créer l'utilisateur avec les données sauvegardées
    const newUser = new UserModel(verification.userData);
    await newUser.save();

    // Supprimer le code de vérification utilisé
    await clearCodes(email, "registration");

    return NextResponse.json(
      { 
        message: "Compte vérifié avec succès",
        user: {
          id: newUser._id,
          email: newUser.email,
          firstname: newUser.firstname,
          lastname: newUser.lastname
        }
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur vérification:", error);
    return NextResponse.json(
      { message: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
