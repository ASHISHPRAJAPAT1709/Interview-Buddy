"use client";

import { useRef, useState, type DragEvent } from "react";
import { motion } from "framer-motion";
import { UploadCloud, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { auth } from "@/lib/firebase";

type ResumeAnalysisResult = {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
};

export default function ResumeAnalysis() {
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ResumeAnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setResult(null);
      setErrorMessage(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      setErrorMessage("Please upload a resume file.");
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    setResult(null);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error("You must be logged in to upload a resume.");
      }

      const token = await currentUser.getIdToken(true);
      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await fetch("/api/resume/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const uploadData = await uploadResponse.json();
      if (!uploadResponse.ok || !uploadData.success) {
        throw new Error(uploadData.error || uploadData.message || "Resume upload failed.");
      }

      const evaluationResponse = await fetch("/api/ats/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ resumeId: uploadData.resumeId }),
      });

      const evaluationData = await evaluationResponse.json();
      if (!evaluationResponse.ok || !evaluationData.success) {
        throw new Error(evaluationData.error || evaluationData.message || "Resume evaluation failed.");
      }

      const report = evaluationData.report;

      setResult({
        score: report.score,
        matchedKeywords: JSON.parse(report.matchedKeywords || "[]"),
        missingKeywords: JSON.parse(report.missingKeywords || "[]"),
        suggestions: JSON.parse(report.suggestions || "[]"),
      });
    } catch (error: unknown) {
      console.error("Resume analyze error:", error);
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Resume analysis failed. Please try again.");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Resume ATS Analysis</h1>
        <p className="text-foreground/70">Upload your resume to get an AI-powered ATS score and missing keywords.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <GlassCard className="flex flex-col h-full">
          <h2 className="text-xl font-bold mb-4">Upload Resume</h2>
          
          <div 
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="flex-1 min-h-[300px] border-2 border-dashed border-black/20 dark:border-white/20 rounded-xl flex flex-col items-center justify-center p-8 text-center transition-colors hover:bg-black/5 dark:hover:bg-white/5 relative overflow-hidden"
          >
            {isAnalyzing && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                <div className="w-16 h-16 relative">
                  <div className="absolute inset-0 border-4 border-neon-purple/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-neon-purple border-t-transparent rounded-full animate-spin" />
                </div>
                <p className="mt-4 font-medium animate-pulse text-neon-purple">Analyzing your resume with Gemini AI...</p>
              </div>
            )}

            {!file ? (
              <>
                <div className="w-16 h-16 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center mb-4 text-foreground/50">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold mb-2">Drag & Drop Resume File Here</h3>
                <p className="text-sm text-foreground/50 mb-6">or click to browse from your computer</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.jpg,.jpeg,.png,.webp"
                  aria-label="Upload resume file"
                  className="hidden"
                  id="resume-upload"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                      setResult(null);
                      setErrorMessage(null);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center rounded-full bg-blue-600 text-white px-5 py-2 text-sm font-medium hover:bg-blue-700 transition"
                >
                  Select File
                </button>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-neon-blue/10 flex items-center justify-center mb-4 text-neon-blue">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold mb-2">{file.name}</h3>
                <p className="text-sm text-foreground/50 mb-6">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setResult(null);
                      setErrorMessage(null);
                    }}
                    className="px-4 py-2 rounded-full text-sm border border-black/10 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10"
                    disabled={isAnalyzing}
                  >
                    Remove
                  </button>
                  <GradientButton onClick={handleAnalyze} disabled={isAnalyzing}>
                    {isAnalyzing ? "Analyzing..." : "Analyze Resume"}
                  </GradientButton>
                </div>
              </>
            )}
          </div>
        </GlassCard>

        {result ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <GlassCard className="h-full flex flex-col bg-gradient-to-br from-neon-blue/5 to-neon-purple/5 border-neon-blue/20">
              <h2 className="text-xl font-bold mb-6">Analysis Results</h2>
              
              <div className="flex items-center gap-6 mb-8">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-24 h-24 transform -rotate-90">
                    <path
                      className="text-black/10 dark:text-white/10"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      className="text-neon-blue"
                      strokeDasharray={`${result.score}, 100`}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-black text-gradient">{result.score}</span>
                    <span className="text-[10px] text-foreground/50 uppercase font-bold">ATS Score</span>
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-lg">Good, but needs improvement.</h3>
                  <p className="text-sm text-foreground/70">Your resume might not pass some strict automated ATS filters.</p>
                </div>
              </div>

              <div className="space-y-6 flex-1">
                <div>
                  <h3 className="font-bold mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-500" />
                    Missing Keywords
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {result.missingKeywords.map((kw: string) => (
                      <span key={kw} className="px-3 py-1 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-full text-xs font-medium">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-bold mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    AI Suggestions
                  </h3>
                  <ul className="space-y-2">
                    {result.suggestions.map((sug: string, i: number) => (
                      <li key={i} className="text-sm text-foreground/80 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neon-purple mt-1.5 flex-shrink-0" />
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        ) : errorMessage ? (
          <GlassCard className="h-full flex flex-col items-center justify-center text-center p-8">
            <p className="text-red-400 text-sm">{errorMessage}</p>
          </GlassCard>
        ) : (
          <GlassCard className="h-full flex flex-col items-center justify-center text-center p-8 opacity-50">
            <div className="w-20 h-20 mb-4 opacity-50">
              <svg viewBox="0 0 100 100" className="w-full h-full text-foreground" fill="currentColor">
                <path d="M50 0C22.4 0 0 22.4 0 50s22.4 50 50 50 50-22.4 50-50S77.6 0 50 0zm0 90C27.9 90 10 72.1 10 50S27.9 10 50 10s40 17.9 40 40-17.9 40-40 40z"/>
                <path d="M50 30c-11 0-20 9-20 20s9 20 20 20 20-9 20-20-9-20-20-20zm0 30c-5.5 0-10-4.5-10-10s4.5-10 10-10 10 4.5 10 10-4.5 10-10 10z"/>
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-2">Upload a resume to see results</h3>
            <p className="text-sm text-foreground/50">Our AI will analyze your resume against standard ATS systems and provide a detailed report.</p>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
