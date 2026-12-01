"use client";

import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

interface HabitStreakProps {
  streak: { current: number; longest: number };
}

export function HabitStreak({ streak }: HabitStreakProps) {
  const tone = streak.current === 0 ? "text-muted-foreground" : streak.current < 7 ? "text-chart-4" : streak.current < 30 ? "text-chart-2" : "text-chart-1";
  return (
    <div className="flex items-center gap-2 text-sm">
      <Flame className={cn("h-4 w-4", tone)} />
      <span className={cn("font-medium tabular-nums", tone)}>
        {streak.current} day{streak.current !== 1 ? "s" : ""} streak
      </span>
      <span className="text-xs text-muted-foreground">(Best {streak.longest})</span>
    </div>
  );
}