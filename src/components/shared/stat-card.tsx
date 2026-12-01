import type React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: string;
  className?: string;
  onClick?: () => void;
}

export function StatCard({ label, value, hint, icon, tone, className, onClick }: StatCardProps) {
  const toneClass = tone ?? "bg-primary/10 text-primary";

  return (
    <Card
      className={cn(
        "border-border/70 shadow-none transition-colors",
        onClick && "cursor-pointer hover:border-border hover:bg-muted/20",
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0 space-y-0.5 sm:space-y-1">
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
            <div className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</div>
            {hint && <div className="text-[11px] leading-4 text-muted-foreground sm:text-xs sm:leading-5">{hint}</div>}
          </div>
          {icon && (
            <div className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-9", toneClass)}>
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
