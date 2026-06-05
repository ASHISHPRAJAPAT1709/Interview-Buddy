import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { adminAuth } from "@/lib/firebase-admin";

export async function getUserFromRequest(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  const sessionToken = req.cookies.get("session")?.value;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.split("Bearer ")[1]
    : sessionToken;

  if (!token) {
    return null;
  }

  try {
    let decodedToken;
    if (authHeader?.startsWith("Bearer ")) {
      decodedToken = await adminAuth.verifyIdToken(token);
    } else {
      try {
        decodedToken = await adminAuth.verifySessionCookie(token, true);
      } catch (err: any) {
        if (err.code === 'auth/argument-error') {
          // Fallback to verifying as an ID token for legacy tokens
          decodedToken = await adminAuth.verifyIdToken(token);
        } else {
          throw err;
        }
      }
    }

    return await prisma.user.findUnique({
      where: {
        firebaseUid: decodedToken.uid,
      },
    });
  } catch (error) {
    console.error("Authentication failed:", error);

    return null;
  }
}
