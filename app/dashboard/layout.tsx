"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  FileText, 
  Video, 
  MessageSquare, 
  Settings, 
  LogOut 
} from "lucide-react";

const sidebarLinks = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Resume ATS", href: "/resume", icon: FileText },
  { name: "Video Interview", href: "/interview/setup?mode=video", icon: Video },
  { name: "Chat Interview", href: "/interview/setup?mode=chat", icon: MessageSquare },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-r border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 backdrop-blur-xl flex flex-col z-20">
        <div className="p-6">
          <Link href="/" className="text-xl font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-neon flex items-center justify-center text-white font-black text-sm shadow-[0_0_15px_rgba(188,19,254,0.5)]">
              IB
            </div>
            <span className="hidden md:block">Interview Buddy</span>
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4 overflow-x-auto md:overflow-x-visible flex md:flex-col gap-2 md:gap-0 pb-4 md:pb-0">
          {sidebarLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || (pathname.startsWith("/interview") && link.href.includes("interview"));

            return (
              <Link key={link.name} href={link.href} className="flex-shrink-0">
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    isActive
                      ? "bg-black/10 dark:bg-white/10 text-foreground font-medium"
                      : "text-foreground/70 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-neon-purple" : ""}`} />
                  <span className="hidden md:block">{link.name}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 mt-auto hidden md:block">
          <Link href="/login">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-foreground/70 hover:bg-red-500/10 hover:text-red-500 transition-all cursor-pointer">
              <LogOut className="w-5 h-5" />
              <span>Log out</span>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-neon-blue rounded-full mix-blend-multiply filter blur-[128px] opacity-10 animate-pulse-slow pointer-events-none" />
        <div className="p-6 md:p-10 max-w-6xl mx-auto z-10 relative">
          {children}
        </div>
      </main>
    </div>
  );
}
