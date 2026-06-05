"use client";

import { motion } from "framer-motion";
import { Mic, FileText, BarChart } from "lucide-react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";

export default function Home() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col">
      {/* Background blobs for modern neon effect */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-blue rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob" />
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-neon-purple rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-2000" />
      <div className="absolute bottom-1/4 left-1/2 w-96 h-96 bg-neon-pink rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-4000" />

      {/* Navigation */}
      <nav className="w-full p-6 flex justify-between items-center z-10">
        <div className="text-2xl font-bold flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-neon flex items-center justify-center text-white font-black text-sm">
            IB
          </div>
          <span>Interview Buddy</span>
        </div>
        <div className="flex gap-4">
          <Link href="/login">
            <button className="px-4 py-2 rounded-full font-medium hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
              Log in
            </button>
          </Link>
          <Link href="/login?mode=signup">
            <GradientButton>Sign up</GradientButton>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 mb-8 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-neon-blue animate-pulse"></span>
            <span className="text-sm font-medium">Gemini AI Powered Mock Interviews</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6">
            Practice Smarter. <br />
            <span className="text-gradient">Crack Interviews Faster.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-foreground/70 max-w-2xl mb-10">
            AI powered mock interviews with resume analysis, live real-time feedback, and ATS scoring. Master your next tech interview with confidence.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link href="/interview/setup" className="w-full sm:w-auto">
              <GradientButton className="w-full sm:w-auto text-lg px-8 py-4">
                <span className="flex items-center gap-2">
                  <Mic className="w-5 h-5" />
                  Start Interview
                </span>
              </GradientButton>
            </Link>
            <Link href="/resume" className="w-full sm:w-auto">
              <button className="w-full sm:w-auto px-8 py-4 rounded-full font-medium border border-black/10 dark:border-white/20 glass hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex items-center justify-center gap-2 text-lg">
                <FileText className="w-5 h-5" />
                Upload Resume
              </button>
            </Link>
          </div>
        </motion.div>

        {/* Features Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 max-w-6xl w-full text-left"
        >
          <GlassCard className="flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-neon-blue/10 flex items-center justify-center text-neon-blue">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">Resume Analysis</h3>
            <p className="text-foreground/70">Upload your resume and get instant ATS scoring and tailored interview questions based on your projects.</p>
          </GlassCard>
          
          <GlassCard className="flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-neon-purple/10 flex items-center justify-center text-neon-purple">
              <Mic className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">Live AI Interviews</h3>
            <p className="text-foreground/70">Experience real-time voice interviews with an AI that listens, understands, and responds like a real HR or Technical recruiter.</p>
          </GlassCard>

          <GlassCard className="flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-neon-pink/10 flex items-center justify-center text-neon-pink">
              <BarChart className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">Actionable Feedback</h3>
            <p className="text-foreground/70">Get detailed performance metrics including confidence scores, technical accuracy, and filler word detection.</p>
          </GlassCard>
        </motion.div>
      </main>
    </div>
  );
}
