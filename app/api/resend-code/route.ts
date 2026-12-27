import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { connectDB } from "@/lib/db";
import { TOO_MANY_CODES, isEmail, issueCode, latestCode, readBody } from "@/lib/verification-code";
import RegisterTemplate from "@/components/registerTemplate";

export async function POST(request: NextRequest) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const body = await readBody(request);
    const { email } = body;

    // Validation
    if (!isEmail(email)) {
      return NextResponse.json(
        { message: "Email requis" },
        { status: 400 }
      );
    }

    // Vérifier s'il existe un code de vérification en attente
    await connectDB();
    const existingVerification = await latestCode(email, "registration");

    if (!existingVerification) {
      return NextResponse.json(
        { message: "Aucun code de vérification trouvé pour cet email" },
        { status: 400 }
      );
    }

    // Créer un nouveau code, valable 30 minutes, avec les mêmes informations
    const newVerificationCode = await issueCode(email, "registration", 30, existingVerification.userData);
    if (!newVerificationCode) {
      return NextResponse.json({ message: TOO_MANY_CODES }, { status: 429 });
    }

    // Envoyer le nouveau code par email
    try {
      await resend.emails.send({
        from: "Yodi Cosmetics <noreply@ibendouma.com>",
        to: [email],
        subject: "Nouveau code de vérification - Yodi Cosmetics",
        react: await RegisterTemplate({
          firstname: existingVerification.userData.firstname,
          verificationCode: newVerificationCode,
        }),
      });
    } catch (emailError) {
      console.error("Erreur envoi email:", emailError);
      // Ne pas faire échouer la requête si l'email ne peut pas être envoyé
    }

    return NextResponse.json(
      { 
        message: "Un nouveau code de vérification a été envoyé à votre email"
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur renvoi code:", error);
    return NextResponse.json(
      { message: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
