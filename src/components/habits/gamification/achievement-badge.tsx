"use client";

import type { Badge, Achievement } from "@/types";
import { Trophy, Star, Flame, Target, Calendar, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge as UIBadge } from "@/components/ui/badge";

interface AchievementBadgeProps {
  badge?: Badge;
  achievement?: Achievement;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
}

const iconMap = { trophy: Trophy, star: Star, flame: Flame, target: Target, calendar: Calendar, zap: Zap };

export function AchievementBadge({ badge, achievement, size = "md", showProgress = false }: AchievementBadgeProps) {
  const item = badge || achievement;
  if (!item) return null;
  const IconComponent = iconMap[item.icon as keyof typeof iconMap] || Trophy;
  const isCompleted = badge ? true : achievement?.completed;
  const progress = achievement?.progress || 0;
  const target = achievement?.target || 1;
  const progressPercent = Math.min((progress / target) * 100, 100);
  const sizeClasses = { sm: "size-11 p-2", md: "size-14 p-3", lg: "size-18 p-4" };
  const iconSizes = { sm: "h-4 w-4", md: "h-5 w-5", lg: "h-7 w-7" };

  return (
    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative">
      <Card className={`${sizeClasses[size]} border-border/70 shadow-none ${isCompleted ? "bg-primary/5" : "bg-muted/30 opacity-70"}`}>
        <CardContent className="flex h-full items-center justify-center p-0">
          <IconComponent className={`${iconSizes[size]} ${isCompleted ? "text-primary" : "text-muted-foreground"}`} />
        </CardContent>
        {showProgress && achievement && !achievement.completed && (
          <div className="absolute inset-x-1 -bottom-1 h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${progressPercent}%` }} />
          </div>
        )}
      </Card>
      {isCompleted && <UIBadge className="absolute -right-1 -top-1 h-4 min-w-4 px-1 text-[10px]">✓</UIBadge>}
    </motion.div>
  );
}