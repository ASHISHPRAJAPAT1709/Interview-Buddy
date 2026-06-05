import * as React from "react"
import { cn } from "@/lib/utils"

export function GlassCard({ className, children, ...props }: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn(
        "glass-card rounded-2xl p-6 transition-all duration-300",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
