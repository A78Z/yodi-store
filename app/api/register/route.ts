import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { Resend } from "resend";
import UserModel from "@/lib/models/user";
import { TOO_MANY_CODES, isEmail, isText, issueCode, readBody } from "@/lib/verification-code";
import RegisterTemplate from "@/components/registerTemplate";
import { connectDB } from "@/lib/db";




export async function POST(request: NextRequest) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await connectDB();
    const body = await readBody(request);
    const {
      firstname,
      lastname,
      email,
      phone,
      address,
      city,
      zip,
      country,
      password,
    } = body;

    // Validation des champs requis
    if (
      !isText(firstname) ||
      !isText(lastname) ||
      !isEmail(email) ||
      !isText(phone) ||
      !isText(address) ||
      !isText(city) ||
      !isText(password)
    ) {
      return NextResponse.json(
        { message: "Tous les champs obligatoires doivent être remplis" },
        { status: 400 }
      );
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { message: "Un compte avec cet email existe déjà" },
        { status: 400 }
      );
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Données utilisateur à sauvegarder
    const userData = {
      firstname,
      lastname,
      email,
      phone,
      address,
      city,
      zip: typeof zip === "string" ? zip : "",
      country: typeof country === "string" ? country : "",
      password: hashedPassword,
    };

    // Créer le code de vérification, valable 30 minutes
    const verificationCode = await issueCode(email, "registration", 30, userData);
    if (!verificationCode) {
      return NextResponse.json({ message: TOO_MANY_CODES }, { status: 429 });
    }

    // Envoyer l'email de vérification
    try {
      await resend.emails.send({
        from: "Yodi Cosmetics <noreply@ibendouma.com>",
        to: [email],
        subject: "Vérifiez votre compte Yodi Cosmetics",
        react: await RegisterTemplate({
          firstname,
          verificationCode,
        }),
      });
    } catch (emailError) {
      console.error("Erreur envoi email:", emailError);
      // Ne pas faire échouer l'inscription si l'email ne peut pas être envoyé
    }

    return NextResponse.json(
      {
        message: "Un code de vérification a été envoyé à votre email.",
        email,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur inscription:", error);
    return NextResponse.json(
      { message: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
