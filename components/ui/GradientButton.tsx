"use client";

import * as React from "react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

export interface GradientButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const GradientButton = React.forwardRef<HTMLButtonElement, GradientButtonProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        ref={ref}
        className={cn(
          "relative group overflow-hidden rounded-full p-[2px]",
          className
        )}
        {...(props as any)}
      >
        <span className="absolute inset-0 bg-gradient-neon opacity-70 group-hover:opacity-100 transition-opacity duration-300 rounded-full blur-sm" />
        <span className="absolute inset-0 bg-gradient-neon rounded-full" />
        <span className="relative flex items-center justify-center bg-background px-6 py-3 rounded-full text-foreground font-medium transition-colors">
          {children}
        </span>
      </motion.button>
    )
  }
)

GradientButton.displayName = "GradientButton"
