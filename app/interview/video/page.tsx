"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import { motion } from "framer-motion";
import { Mic, MicOff, Video, VideoOff, PhoneOff, AlertCircle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { useRouter } from "next/navigation";

type InterviewConfig = {
  role: string;
  difficulty: string;
  interviewId?: string;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export default function VideoInterview() {
  const router = useRouter();
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [currentQuestion, setCurrentQuestion] = useState("Preparing your first interview question...");
  const [timeRemaining, setTimeRemaining] = useState(120); // 2 minutes per answer
  const [config, setConfig] = useState<InterviewConfig | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [questionLoading, setQuestionLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [assistantVoice, setAssistantVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recognitionRunningRef = useRef(false);
  const fetchedFirstQuestionRef = useRef(false);

  type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;
 
const [conversationHistory, setConversationHistory] = useState<
  { question: string; answer: string }[]
>([]);

const silenceTimerRef = useRef<NodeJS.Timeout | null>(null); 
  const getSpeechRecognitionClass = useCallback((): SpeechRecognitionConstructor | null => {
    if (typeof window === "undefined") return null;

    const win = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    return win.SpeechRecognition || win.webkitSpeechRecognition || null;
  }, []);

const chooseAssistantVoice = useCallback(() => {
  if (typeof window === "undefined") return;

  const voices = window.speechSynthesis.getVoices();

  const indianVoice =
    voices.find((voice) =>
      voice.lang.toLowerCase().includes("en-in")
    ) ||
    voices.find((voice) =>
      voice.name.toLowerCase().includes("india")
    );

  setAssistantVoice(indianVoice || voices[0] || null);
}, []);

const speakText = useCallback(
  (text: string) => {
    if (typeof window === "undefined" || !text.trim()) return;

    window.speechSynthesis.cancel();

    if (recognitionRef.current && recognitionRunningRef.current) {
      recognitionRef.current.stop();
      recognitionRunningRef.current = false;
    }

    const voices = window.speechSynthesis.getVoices();
    const utterance = new SpeechSynthesisUtterance(text);

    utterance.voice =
      assistantVoice ||
      voices.find((v) => v.lang.toLowerCase().includes("en-in")) ||
      voices[0] ||
      null;

    utterance.lang = "en-IN";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setIsAiSpeaking(true);
    };

   utterance.onend = () => {
  setIsAiSpeaking(false);

  setTimeout(() => {
    try {
      if (
        recognitionRef.current &&
        isMicOn &&
        !recognitionRunningRef.current
      ) {
        recognitionRef.current.start();
      }
    } catch {}
  }, 800);
};

    window.speechSynthesis.speak(utterance);
  },
  [assistantVoice]
);

const fetchQuestion = useCallback(
  async (answer = "") => {
    if (!config || !config.interviewId || questionLoading) return;

    setQuestionLoading(true);
    setErrorMessage("");

    try {
      let questionToAsk = "Tell me about yourself.";

      if (!answer) {
        // Initial load: fetch history
        const res = await fetch(`/api/interview/${config.interviewId}`);
        const data = await res.json();
        if (data.success && data.interview.messages.length > 0) {
          const aiMessages = data.interview.messages.filter((m: any) => m.sender === 'AI');
          if (aiMessages.length > 0) {
            questionToAsk = aiMessages[aiMessages.length - 1].message;
          }
        }
      } else {
        // Send answer, get next question
        const response = await fetch("/api/interview/message", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            interviewId: config.interviewId,
            answer,
          }),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.message || err.error || "Failed to fetch question");
        }
        const data = await response.json();
        if (data.nextQuestion) {
          questionToAsk = data.nextQuestion.replace(/\*/g, "").trim();
        }
      }

      setCurrentQuestion(questionToAsk);

      setTimeout(() => {
        speakText(questionToAsk);
      }, 500);
    } catch (error) {
      console.error(error);
      setErrorMessage("Failed to generate question");
      setCurrentQuestion("Unable to generate interview question.");
    } finally {
      setQuestionLoading(false);
    }
  },
  [config, questionLoading, speakText]
);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedConfig = localStorage.getItem("ib_config");
    if (!storedConfig) {
      setConfig({ role: "Frontend Developer", difficulty: "Medium" });
      return;
    }

    try {
      const parsed = JSON.parse(storedConfig);
      if (parsed?.role && parsed?.difficulty) {
        setConfig({
          role: parsed.role,
          difficulty: parsed.difficulty,
          interviewId: typeof parsed.interviewId === "string" ? parsed.interviewId : undefined,
        });
        return;
      }
    } catch {
      // ignore invalid storage
    }

    setConfig({ role: "Frontend Developer", difficulty: "Medium" });
  }, []);

 useEffect(() => {
  if (!config || fetchedFirstQuestionRef.current) return;

  fetchedFirstQuestionRef.current = true;

  fetchQuestion();
}, [config]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognitionClass = getSpeechRecognitionClass();

    if (!SpeechRecognitionClass) {
      setSpeechSupported(false);
      return;
    }

    setSpeechSupported(true);

    if (!recognitionRef.current) {
      const recognition = new SpeechRecognitionClass() as SpeechRecognitionInstance;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-IN";

      recognition.onstart = () => {
        recognitionRunningRef.current = true;
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const text = Array.from(event.results)
          .map((result: any) =>
            Array.from(result as any)
              .map((res: any) => res.transcript)
              .join("")
          )
          .join(" ");

        setTranscript(text);

        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        silenceTimerRef.current = setTimeout(() => {
          if (text.trim().length > 10 && !isAiSpeaking) {
            handleNextQuestion(text);
          }
        }, 4000);
      };

      recognition.onerror = (event: any) => {
        console.log("Speech Error:", event.error);

        recognitionRunningRef.current = false;
        setIsListening(false);

        if (event.error === "no-speech") {
          return;
        }

        if (event.error === "network") {
          setErrorMessage("Speech network issue");
          return;
        }

        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setErrorMessage("Please allow microphone access");
          setIsMicOn(false);
        }
      };

      recognition.onend = () => {
  recognitionRunningRef.current = false;
  setIsListening(false);

  if (isMicOn && !isAiSpeaking) {
    setTimeout(() => {
      try {
        if (
          recognitionRef.current &&
          !recognitionRunningRef.current
        ) {
          recognitionRef.current.start();
        }
      } catch {}
    }, 1000);
  }
};
      recognitionRef.current = recognition;
    }

    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (
      isMicOn &&
      !isAiSpeaking &&
      !recognitionRunningRef.current
    ) {
      try {
        recognition.start();
      } catch {}
    }

    return () => {
      if (recognitionRunningRef.current) {
        recognition.stop();
        recognitionRunningRef.current = false;
      }
    };
  }, [isMicOn, isAiSpeaking]);

  useEffect(() => {
    const speechSynthesisSupported = typeof window !== "undefined" && "speechSynthesis" in window;
    if (!speechSynthesisSupported) return;
    chooseAssistantVoice();
    window.speechSynthesis.onvoiceschanged = chooseAssistantVoice;

    return () => {
      if (typeof window !== "undefined") {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [chooseAssistantVoice]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isMicOn && !isAiSpeaking) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }

 

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMicOn, isAiSpeaking]);

  const handleEndCall = async () => {
    if (config?.interviewId) {
      try {
        await fetch("/api/interview/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ interviewId: config.interviewId })
        });
      } catch (error) {
        console.error(error);
      }
    }
    router.push("/dashboard");
  };

const handleNextQuestion = async (
  answer: string = transcript
) => {
  if (!answer.trim()) return;

  setTranscript("");
  setTimeRemaining(120);

  await fetchQuestion(answer);
};

const handleRetryQuestion = async () => {
  await fetchQuestion(transcript || "");
};

  return (
    <div className="min-h-screen bg-background flex flex-col p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
            Live Interview Room
          </h1>
          <p className="text-sm text-foreground/70">
            {config ? `${config.role} | ${config.difficulty} difficulty` : "Loading interview configuration..."}
          </p>
        </div>
        <div className="flex items-center gap-4 bg-black/5 dark:bg-white/5 px-4 py-2 rounded-full font-mono text-sm border border-black/10 dark:border-white/10">
          Time Remaining: {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main AI View */}
        <div className="lg:col-span-2 relative rounded-3xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center min-h-[400px]">
          {/* AI Audio Waveform Visualizer */}
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            {isAiSpeaking ? (
              <div className="flex items-center justify-center gap-2">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      height: ["20px", "80px", "40px", "100px", "20px"],
                    }}
                    transition={{
                      duration: 1.3,
                      repeat: Infinity,
                      delay: i * 0.12,
                      ease: "easeInOut",
                    }}
                    className="w-4 bg-neon-purple rounded-full mix-blend-screen"
                    style={{
                      boxShadow: "0 0 25px rgba(188,19,254,0.45)",
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="w-32 h-32 rounded-full bg-black/10 dark:bg-white/10 border-4 border-neon-purple/20 flex items-center justify-center pulse-slow shadow-[0_0_50px_rgba(188,19,254,0.1)]">
                <div className="w-16 h-16 rounded-full bg-neon-purple/20" />
              </div>
            )}
          </div>

          <div className="absolute bottom-6 left-6 right-6 z-20">
            <GlassCard className="p-4 bg-background/90 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div>
                  <p className="text-sm font-bold text-neon-purple">AI Interviewer</p>
                  <p className="text-xs text-foreground/60">Voice: {assistantVoice?.name || "AI Assistant"}</p>
                </div>
                <div className="text-xs text-foreground/60">
                  {questionLoading ? "Generating..." : isAiSpeaking ? "Asking..." : "Ready"}
                </div>
              </div>
              <motion.p
                key={currentQuestion}
                initial={{ opacity: 0.5, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="text-lg"
              >
                {currentQuestion}
              </motion.p>
              {questionLoading ? (
                <p className="text-xs text-foreground/60 mt-2">Generating a question for you...</p>
              ) : null}
            </GlassCard>
          </div>
        </div>

        {/* User Camera & Controls */}
        <div className="flex flex-col gap-6">
          <div className="relative rounded-3xl overflow-hidden bg-black aspect-video border border-black/10 dark:border-white/10">
            {isCamOn ? (
              <Webcam
                audio={false}
                mirrored={true}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-black/5 dark:bg-white/5">
                <VideoOff className="w-12 h-12 text-foreground/30" />
              </div>
            )}
            <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full text-white text-xs">
              You
            </div>
            <div className="absolute top-4 right-4 bg-orange-500/80 backdrop-blur-md px-3 py-1.5 rounded-full text-white text-xs flex items-center gap-1 opacity-0 hover:opacity-100 transition-opacity">
              <AlertCircle className="w-3 h-3" />
              Maintain eye contact
            </div>
          </div>

          <GlassCard className="flex-1 flex flex-col">
            <h3 className="font-bold mb-2">Live Transcript</h3>
            <div className={`flex-1 bg-black/5 dark:bg-white/5 rounded-xl p-4 overflow-y-auto mb-4 min-h-[150px] transition-all ${isAiSpeaking ? "border border-neon-purple/40 animate-pulse" : "border border-transparent"}`}>
              {speechSupported ? (
                transcript ? (
                  <p className="text-sm text-foreground/80 leading-relaxed">{transcript}</p>
                ) : (
                  <p className="text-sm text-foreground/40 italic flex items-center h-full justify-center">
                    {isAiSpeaking ? "AI is asking your next question..." : isListening ? "Listening to your answer..." : "Microphone is off. Turn on the mic to start transcribing."}
                  </p>
                )
              ) : (
                <p className="text-sm text-red-400 italic flex items-center h-full justify-center">
                  Your browser does not support live transcription.
                </p>
              )}
            </div>

            {errorMessage ? (
              <div className="space-y-3 mb-3">
                <p className="text-sm text-red-500">{errorMessage}</p>
                <button
                  type="button"
                  onClick={handleRetryQuestion}
                  disabled={questionLoading}
                  className="w-full py-3 rounded-xl border border-red-500 bg-red-500/10 text-red-500 hover:bg-red-500/15 font-medium transition-colors disabled:opacity-50"
                >
                  {questionLoading ? "Retrying..." : "Retry Question"}
                </button>
              </div>
            ) : null}

            <div className="flex justify-between mt-auto pt-4 border-t border-black/10 dark:border-white/10">
              <div className="flex gap-2">
                <button
                  onClick={() => setIsMicOn(!isMicOn)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isMicOn ? "bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10" : "bg-red-500 text-white"
                  }`}
                >
                  {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => setIsCamOn(!isCamOn)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isCamOn ? "bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10" : "bg-red-500 text-white"
                  }`}
                >
                  {isCamOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                </button>
              </div>
              <button
                onClick={handleEndCall}
                className="px-6 rounded-full bg-red-500 hover:bg-red-600 text-white font-medium flex items-center gap-2 transition-colors"
              >
                <PhoneOff className="w-4 h-4" />
                End
              </button>
            </div>

            <button
              onClick={() => handleNextQuestion(transcript)}
              disabled={isAiSpeaking || questionLoading}
              className="w-full mt-4 py-3 rounded-xl border border-neon-blue/50 text-neon-blue hover:bg-neon-blue/10 font-medium transition-colors disabled:opacity-50"
            >
              {questionLoading ? "Loading next question..." : "Finish Answer & Next"}
            </button>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
