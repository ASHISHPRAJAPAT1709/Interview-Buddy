"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Settings, Play, Video, MessageSquare } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";

const roles = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Java Developer",
  "HR Interview"
];

const difficulties = ["Easy", "Medium", "Hard"];

function InterviewSetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultMode = searchParams.get("mode") === "chat" ? "chat" : "video";
  
  const [role, setRole] = useState(roles[0]);
  const [difficulty, setDifficulty] = useState(difficulties[1]);
  const [mode, setMode] = useState<"video" | "chat">(defaultMode);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleStart = async () => {
    setIsStarting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/interview/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role, difficulty, type: mode }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setErrorMessage(data.error || data.message || "Unable to start interview.");
        return;
      }

      localStorage.setItem(
        "ib_config",
        JSON.stringify({
          role,
          difficulty,
          mode,
          interviewId: data.interviewId,
        })
      );

      router.push(`/interview/${mode}`);
    } catch (error) {
      console.error("Interview start failed:", error);
      setErrorMessage("Failed to start interview. Please try again.");
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 rounded-full bg-neon-purple/10 flex items-center justify-center text-neon-purple mx-auto mb-4">
          <Settings className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Configure Interview</h1>
        <p className="text-foreground/70">Customize your mock interview experience before starting.</p>
      </div>

      <GlassCard className="p-8">
        <div className="space-y-8">
          {/* Mode Selection */}
          <div>
            <label className="text-sm font-bold mb-3 block uppercase tracking-wider text-foreground/70">Interview Mode</label>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setMode("video")}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${
                  mode === "video" 
                    ? "border-neon-blue bg-neon-blue/10 text-foreground" 
                    : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 text-foreground/70"
                }`}
              >
                <Video className="w-6 h-6" />
                <span className="font-medium">Video Interview</span>
              </button>
              
              <button 
                onClick={() => setMode("chat")}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${
                  mode === "chat" 
                    ? "border-neon-purple bg-neon-purple/10 text-foreground" 
                    : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 text-foreground/70"
                }`}
              >
                <MessageSquare className="w-6 h-6" />
                <span className="font-medium">Text Chat</span>
              </button>
            </div>
          </div>

          {/* Role Selection */}
          <div>
            <label className="text-sm font-bold mb-3 block uppercase tracking-wider text-foreground/70">Job Role</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {roles.map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    role === r 
                      ? "bg-foreground text-background" 
                      : "bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty Selection */}
          <div>
            <label className="text-sm font-bold mb-3 block uppercase tracking-wider text-foreground/70">Difficulty Level</label>
            <div className="flex gap-4 bg-black/5 dark:bg-white/5 p-1 rounded-xl w-fit">
              {difficulties.map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                    difficulty === d 
                      ? "bg-background shadow-md text-foreground" 
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-black/10 dark:border-white/10">
            {errorMessage ? (
              <p className="text-sm text-red-400 mb-4">{errorMessage}</p>
            ) : null}

            <div className="flex justify-end">
              <GradientButton onClick={handleStart} className="px-8" disabled={isStarting}>
                <span className="flex items-center gap-2">
                  <Play className="w-4 h-4 fill-current" />
                  {isStarting ? "Starting..." : "Start Interview"}
                </span>
              </GradientButton>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

export default function InterviewSetup() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center p-8">Loading configuration...</div>}>
      <InterviewSetupContent />
    </Suspense>
  );
}
