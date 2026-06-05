"use client";

import { GlassCard } from "@/components/ui/GlassCard";
import { BarChart, Activity, Target, MessageCircle, AlertTriangle } from "lucide-react";

const getBarHeightClass = (value: number) => {
  if (value >= 90) return "h-5/6";
  if (value >= 80) return "h-4/6";
  if (value >= 70) return "h-3/6";
  if (value >= 60) return "h-2/6";
  return "h-1/6";
};

export default function AnalyticsPage() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold mb-2">Performance Analytics</h1>
        <p className="text-foreground/70">Detailed breakdown of your interview metrics and AI feedback.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Overall Score", value: "82%", icon: Target, color: "text-neon-blue" },
          { label: "Communication", value: "88%", icon: MessageCircle, color: "text-neon-purple" },
          { label: "Technical", value: "76%", icon: Activity, color: "text-neon-pink" },
          { label: "Confidence", value: "90%", icon: BarChart, color: "text-green-500" },
        ].map((stat, i) => (
          <GlassCard key={i} className="flex flex-col gap-2 p-4">
            <div className={`p-2 w-fit rounded-lg bg-black/5 dark:bg-white/5 ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-sm text-foreground/70">{stat.label}</p>
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <GlassCard className="h-[400px] flex flex-col">
          <h2 className="text-xl font-bold mb-6">Score History</h2>
          <div className="flex-1 flex items-end justify-between gap-2 px-2 pb-8 border-b border-l border-black/10 dark:border-white/10 relative">
            {/* Simple CSS Chart */}
            {[65, 70, 68, 75, 82, 80, 88].map((val, i) => (
              <div key={i} className="w-full flex flex-col items-center gap-2 group">
                <div 
                  className={`w-full ${getBarHeightClass(val)} bg-gradient-to-t from-neon-blue/50 to-neon-purple rounded-t-sm transition-all group-hover:opacity-80 relative`}
                >
                  <span className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-xs font-bold transition-opacity">
                    {val}%
                  </span>
                </div>
              </div>
            ))}
            <div className="absolute -bottom-6 left-0 right-0 flex justify-between text-xs text-foreground/50">
              <span>May 1</span>
              <span>May 15</span>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-4">
          <h2 className="text-xl font-bold mb-2">Areas for Improvement</h2>
          
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 flex gap-4 items-start">
              <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-orange-500 mb-1">State Management Answers</h3>
                <p className="text-sm text-foreground/80">You tend to give brief answers when asked about complex state management scenarios. Try using the STAR method.</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-neon-blue/10 border border-neon-blue/20 flex gap-4 items-start">
              <Activity className="w-5 h-5 text-neon-blue flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-neon-blue mb-1">Speaking Pace</h3>
                <p className="text-sm text-foreground/80">Your speaking pace increases significantly during technical questions. Take a breath and slow down to improve clarity.</p>
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-neon-purple/10 border border-neon-purple/20 flex gap-4 items-start">
              <MessageCircle className="w-5 h-5 text-neon-purple flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-neon-purple mb-1">Filler Words</h3>
                <p className="text-sm text-foreground/80">You used &apos;um&apos; and &apos;like&apos; 14 times in your last 10-minute interview. Try pausing silently instead.</p>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
