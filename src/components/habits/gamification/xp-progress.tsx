"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Zap, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

interface XPProgressProps {
  currentXP: number;
  level: number;
  xpToNextLevel: number;
  totalXPForNextLevel: number;
  recentXPGain?: number;
}

export function XPProgress({ currentXP, level, xpToNextLevel, totalXPForNextLevel, recentXPGain = 0 }: XPProgressProps) {
  const progressPercent = ((totalXPForNextLevel - xpToNextLevel) / totalXPForNextLevel) * 100;
  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Zap className="h-4 w-4 text-muted-foreground" />
          Level {level}
          {recentXPGain > 0 && (
            <motion.span initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="inline-flex items-center gap-1 text-xs font-medium text-chart-3">
              <TrendingUp className="h-3 w-3" />+{recentXPGain} XP
            </motion.span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span className="tabular-nums">{currentXP.toLocaleString()} XP</span>
          <span className="tabular-nums">{xpToNextLevel} XP to next level</span>
        </div>
        <Progress value={progressPercent} className="h-2" />
        <p className="text-center text-xs text-muted-foreground">{Math.round(progressPercent)}% to Level {level + 1}</p>
      </CardContent>
    </Card>
  );
}