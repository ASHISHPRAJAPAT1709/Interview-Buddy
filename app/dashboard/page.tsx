"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  User,
  FileText,
  MessageSquare,
  Star,
  TrendingUp,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";

interface DashboardData {
  user: {
    name: string;
    email: string;
    profileImage?: string;
  };
  interviewCount: number;
  resumeCount: number;
  latestATSReport: {
    score: number;
    createdAt: string;
    matchedKeywords: string[];
    missingKeywords: string[];
    suggestions: string[];
  } | null;
  averageRating: number;
  interviews: {
    role: string;
    difficulty: string;
    createdAt: string;
    feedback?: {
      score: number;
      summary: string;
      strengths: string;
      weaknesses: string;
    } | null;
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchDashboard(user);
      } else {
        setLoading(false);
        setError("Please log in to view the dashboard.");
      }
    });

    return () => unsubscribe();
  }, []);

  const fetchDashboard = async (user: FirebaseUser) => {
    try {
      const token = await user.getIdToken(true);
      const res = await fetch("/api/user/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.message || "Failed to fetch dashboard");
      }

      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error(error);
      setError(error instanceof Error ? error.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        Loading Dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        {error ?? "Failed to load dashboard"}
      </div>
    );
  }

  const latestATS = data.latestATSReport?.score ?? 0;
  const averageRating = data.averageRating;

  return (
    <div className="min-h-screen p-6 bg-background text-white">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-white/10 flex items-center justify-center">
            {data.user.profileImage ? (
              <img
                src={data.user.profileImage}
                alt="profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-8 h-8" />
            )}
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              Welcome, {data.user.name}
            </h1>
            <p className="text-white/60">{data.user.email}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-10">

          {/* ATS Score */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="bg-white/5 border border-white/10 rounded-2xl p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <TrendingUp className="text-green-400" />
              <h2 className="text-xl font-semibold">ATS Score</h2>
            </div>

            <div className="text-5xl font-bold text-green-400">
              {latestATS}%
            </div>

            <p className="text-white/60 mt-2">
              Latest resume analysis score
            </p>
          </motion.div>

          {/* Interviews */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="bg-white/5 border border-white/10 rounded-2xl p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <MessageSquare className="text-blue-400" />
              <h2 className="text-xl font-semibold">
                Interviews Taken
              </h2>
            </div>

            <div className="text-5xl font-bold text-blue-400">
              {data.interviewCount}
            </div>

            <p className="text-white/60 mt-2">
              Total completed interviews
            </p>
          </motion.div>

          {/* Feedback */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="bg-white/5 border border-white/10 rounded-2xl p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <Star className="text-yellow-400" />
              <h2 className="text-xl font-semibold">
                Average Rating
              </h2>
            </div>

            <div className="text-5xl font-bold text-yellow-400">
              {averageRating}
            </div>

            <p className="text-white/60 mt-2">
              AI interview performance
            </p>
          </motion.div>
        </div>

        {/* Interview History */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="text-purple-400" />
            <h2 className="text-2xl font-bold">
              Interview History
            </h2>
          </div>

          {data.interviewCount === 0 ? (
            <p className="text-white/60">
              No interviews completed yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.interviews.map((interview, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl bg-white/5 border border-white/10"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold text-lg">
                        {interview.role}
                      </h3>

                      <p className="text-white/60 text-sm">
                        {interview.difficulty} Difficulty
                      </p>
                    </div>

                    <div className="text-sm text-white/50">
                      {new Date(
                        interview.createdAt
                      ).toLocaleDateString()}
                    </div>
                  </div>

                  {interview.feedback && (
                    <div className="mt-4">
                      <p className="text-yellow-400 font-medium">
                        Rating: {Math.round(interview.feedback.score / 10)}/10
                      </p>

                      <p className="text-white/70 mt-2">
                        {interview.feedback.summary}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}