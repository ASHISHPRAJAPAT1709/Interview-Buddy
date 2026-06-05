import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import admin from "@/lib/firebase-admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { token, name: bodyName, profileImage: bodyProfileImage } = body;

    if (!token) {
      return NextResponse.json(
        { error: "No token provided" },
        { status: 400 }
      );
    }

    // Verify Firebase Token
    const decodedToken = await admin.auth().verifyIdToken(token);

    const { uid, email, name: decodedName, picture } = decodedToken;
    const name = bodyName || decodedName || email || "User";
    const profileImage = bodyProfileImage || picture || "";

    // Save user in Prisma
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

    // Create session cookie
    const expiresIn = 60 * 60 * 24 * 7 * 1000; // 7 days in milliseconds
    const sessionCookie = await admin.auth().createSessionCookie(token, { expiresIn });

    const response = NextResponse.json({
      success: true,
      user,
    });

    response.cookies.set("session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 401 }
    );
  }
}