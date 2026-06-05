"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Mail, Lock, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { FirebaseError } from "firebase/app";
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "@/lib/firebase";

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  // Send Firebase token to backend
  const handleBackendAuth = async (
    token: string,
    displayName?: string | null,
    photoURL?: string | null
  ) => {
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          name: displayName,
          profileImage: photoURL,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.push("/dashboard");
      } else {
        setLoginError(data.error || "Authentication failed");
      }
    } catch (error) {
      console.log(error);
      setLoginError("Failed to connect with server");
    }
  };

  // Email Login / Signup
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password || (!isLogin && !name)) {
      return;
    }

    setLoading(true);
    setLoginError("");

    try {
      if (isLogin) {
        // LOGIN
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );

        const token = await userCredential.user.getIdToken(true);

        await handleBackendAuth(
          token,
          userCredential.user.displayName,
          userCredential.user.photoURL
        );
      } else {
        // SIGNUP
        try {
          const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

          // Update Firebase Profile
          if (name) {
            await updateProfile(userCredential.user, {
              displayName: name,
            });
          }

          const token = await userCredential.user.getIdToken(true);
          await handleBackendAuth(token, name || null, null);
        } catch (error: unknown) {
          if (
            error instanceof FirebaseError &&
            error.code === "auth/email-already-in-use"
          ) {
            const existingCredential = await signInWithEmailAndPassword(
              auth,
              email,
              password
            );
            const token = await existingCredential.user.getIdToken(true);
            await handleBackendAuth(
              token,
              existingCredential.user.displayName,
              existingCredential.user.photoURL
            );
          } else {
            throw error;
          }
        }
      }
    } catch (error: unknown) {
      console.log(error);

      if (error instanceof FirebaseError) {
        setLoginError(error.message);
      } else if (error instanceof Error) {
        setLoginError(error.message);
      } else {
        setLoginError("Authentication failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Google Login
  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setLoginError("");

      const result = await signInWithPopup(auth, googleProvider);

      const token = await result.user.getIdToken(true);

      await handleBackendAuth(
        token,
        result.user.displayName,
        result.user.photoURL
      );
    } catch (error: unknown) {
      console.log(error);

      if (error instanceof Error) {
        setLoginError(error.message);
      } else {
        setLoginError("Google authentication failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background relative flex items-center justify-center p-4">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-blue rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob" />

      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-purple rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-2000" />

      <Link
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-foreground/70 hover:text-foreground transition-colors z-10"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to home
      </Link>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md z-10"
      >
        <GlassCard className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">
              {isLogin ? "Welcome back" : "Create an account"}
            </h2>

            <p className="text-foreground/70">
              {isLogin
                ? "Enter your details to access your dashboard."
                : "Start practicing smarter today."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Full Name
                </label>

                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />

                  <input
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-neon-purple transition-all text-black dark:text-white placeholder:text-gray-500"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Email address
              </label>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />

                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-neon-purple transition-all text-black dark:text-white placeholder:text-gray-500"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />

                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-neon-purple transition-all text-black dark:text-white placeholder:text-gray-500"
                  required
                />
              </div>
            </div>

            <GradientButton
              type="submit"
              className="w-full mt-6 py-3"
              disabled={loading}
            >
              {loading
                ? isLogin
                  ? "Signing in..."
                  : "Signing up..."
                : isLogin
                ? "Sign In"
                : "Sign Up"}
            </GradientButton>

            {loginError && (
              <p className="mt-4 text-sm text-red-500">
                {loginError}
              </p>
            )}
          </form>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />

            <span className="text-sm text-foreground/50">
              or
            </span>

            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
          </div>

          <button
            onClick={handleGoogleLogin}
            type="button"
            className="w-full mt-6 py-3 rounded-xl border border-black/10 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />

              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />

              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />

              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>

            Continue with Google
          </button>

          <p className="text-center mt-6 text-sm text-foreground/70">
            {isLogin
              ? "Don't have an account? "
              : "Already have an account? "}

            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-neon-purple font-medium hover:underline"
            >
              {isLogin ? "Sign up" : "Log in"}
            </button>
          </p>
        </GlassCard>
      </motion.div>
    </div>
  );
}