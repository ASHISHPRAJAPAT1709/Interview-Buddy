"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, User, Bot, AlertCircle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { useRouter } from "next/navigation";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
}

export default function ChatInterview() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [config, setConfig] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    const storedConfig = localStorage.getItem("ib_config");
    if (storedConfig) {
      try {
        const parsed = JSON.parse(storedConfig);
        setConfig(parsed);
        if (parsed.interviewId) {
          setInterviewId(parsed.interviewId);
          fetchHistory(parsed.interviewId);
        } else {
           setMessages([{ id: "1", role: "ai", content: "Interview ID not found. Please start a new interview." }]);
        }
      } catch (error) {
         setMessages([{ id: "1", role: "ai", content: "Failed to load interview config." }]);
      }
    }
  }, []);

  const fetchHistory = async (id: string) => {
    try {
      const res = await fetch(`/api/interview/${id}`);
      const data = await res.json();
      if (data.success && data.interview.messages) {
        const history: Message[] = data.interview.messages.map((m: any) => ({
          id: m.id,
          role: m.sender.toLowerCase() === 'ai' ? 'ai' : 'user',
          content: m.message,
        }));
        setMessages(history);
      }
    } catch (error) {
      console.error("Failed to fetch history", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim() || !interviewId) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);

    const currentInput = input;

    setInput("");
    setIsTyping(true);

    try {
      const response = await fetch("/api/interview/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          interviewId,
          answer: currentInput,
        }),
      });

      const data = await response.json();

      if (data.nextQuestion) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "ai",
          content: data.nextQuestion,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        throw new Error("No next question returned");
      }
    } catch (error) {
      console.log(error);

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "ai",
        content: "Failed to process message or generate interview question.",
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleEnd = async () => {
    if (interviewId) {
      setIsTyping(true);
      try {
        await fetch("/api/interview/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ interviewId })
        });
      } catch (error) {
        console.error(error);
      }
    }
    router.push("/dashboard");
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-120px)] flex flex-col">
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
            <Bot className="w-6 h-6 text-neon-blue" />
            AI Chat Interview
          </h1>

          <p className="text-sm text-gray-400">
            {config ? `${config.role} • ${config.difficulty}` : "Loading..."}
          </p>
        </div>

        <button 
          onClick={handleEnd}
          className="px-4 py-2 rounded-xl border border-red-500 text-red-400 hover:bg-red-500/10 transition"
        >
          End Interview
        </button>
      </div>

      {/* MAIN CHAT CARD */}
      <GlassCard className="flex-1 flex flex-col overflow-hidden">
        {/* CHAT AREA */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${
                  msg.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                {/* ICON */}
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === "user"
                      ? "bg-white text-black"
                      : "bg-blue-500/20 text-blue-400"
                  }`}
                >
                  {msg.role === "user" ? (
                    <User className="w-5 h-5" />
                  ) : (
                    <Bot className="w-5 h-5" />
                  )}
                </div>

                {/* MESSAGE */}
                <div
                  className={`max-w-[80%] rounded-2xl px-5 py-4 ${
                    msg.role === "user"
                      ? "bg-white text-black rounded-tr-sm"
                      : "bg-white/5 border border-white/10 text-white rounded-tl-sm"
                  }`}
                >
                  <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* AI TYPING */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-4"
            >
              <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 flex items-center gap-2">
                <motion.div
                  className="w-2 h-2 bg-blue-400 rounded-full"
                  animate={{ y: [0, -5, 0] }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                    delay: 0,
                  }}
                />

                <motion.div
                  className="w-2 h-2 bg-blue-400 rounded-full"
                  animate={{ y: [0, -5, 0] }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                    delay: 0.2,
                  }}
                />

                <motion.div
                  className="w-2 h-2 bg-blue-400 rounded-full"
                  animate={{ y: [0, -5, 0] }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                    delay: 0.4,
                  }}
                />
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* TIP */}
        <div className="px-6 pb-2 text-xs text-orange-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          Try to avoid filler words to improve communication score.
        </div>

        {/* INPUT AREA */}
        <div className="p-4 md:p-6 border-t border-white/10">
          <form
            onSubmit={handleSubmit}
            className="relative flex items-center"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your answer here..."
              className="
                w-full
                bg-white
                text-black
                placeholder:text-gray-500
                border
                border-blue-400
                rounded-full
                pl-6
                pr-16
                py-4
                focus:outline-none
                focus:ring-2
                focus:ring-blue-500
              "
              disabled={isTyping || !interviewId}
            />

            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim() || isTyping || !interviewId}
              className="
                absolute
                right-2
                w-11
                h-11
                rounded-full
                bg-blue-500
                text-white
                flex
                items-center
                justify-center
                disabled:opacity-50
                hover:bg-blue-600
                transition
              "
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </GlassCard>
    </div>
  );
}