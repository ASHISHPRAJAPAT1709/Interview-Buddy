import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import admin from "@/lib/firebase-admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { token, name: bodyName, profileImage: bodyProfileImage } = body;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "No Firebase token provided." },
        { status: 400 }
      );
    }

    const decodedToken = await admin.auth().verifyIdToken(token);
    const { uid, email, name: decodedName, picture } = decodedToken;

    const name = bodyName || decodedName || email || "User";
    const profileImage = bodyProfileImage || picture || "";

    const user = await prisma.user.upsert({
      where: {
        firebaseUid: uid,
      },
      update: {
        email,
        name,
        profileImage,
      },
      create: {
        firebaseUid: uid,
        email: email || "",
        name,
        profileImage,
      },
    });

    return NextResponse.json({
      success: true,
      user,
    });

  } catch (error) {
    console.log(error);

    return NextResponse.json({
      success: false,
      message: "Error creating user",
    });
  }
}