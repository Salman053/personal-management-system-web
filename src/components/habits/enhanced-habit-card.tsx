"use client";

import { useState } from "react";
import type { Habit } from "@/types";
import { Check, X, Edit, Trash2, Archive } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HabitStreak } from "./habit-streak";
import { HabitProgress } from "./habit-weekly-progress";
import { AchievementBadge } from "./gamification/achievement-badge";
import { StreakCelebration } from "./gamification/streak-celebration";

interface EnhancedHabitCardProps {
  habit: Habit;
  completedToday: boolean;
  onToggle: (habitId: string, date: Date, completed: boolean) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habitId: string) => void;
  onArchive: (habitId: string, archived: boolean) => void;
}

export function EnhancedHabitCard({ habit, completedToday, onToggle, onEdit, onDelete, onArchive }: EnhancedHabitCardProps) {
  const [showCelebration, setShowCelebration] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const name = habit.title || habit.name;
  const streakValue = typeof habit.streak === "number" ? habit.streak : habit.streak?.current ?? habit.stats?.streakData?.currentStreak ?? 0;
  const longestStreak = typeof habit.streak === "number" ? habit.streak : habit.streak?.longest ?? (habit.streak as any)?.longestStreak ?? habit.stats?.streakData?.longestStreak ?? 0;
  const xp = habit.xp ?? 0;
  const level = Math.floor(xp / 100) + 1;
  const xpGain = completedToday ? 0 : Math.min((streakValue + 1) * 5, 50);

  const handleToggle = () => {
    const newCompleted = !completedToday;
    onToggle(habit.id, today, newCompleted);
    if (newCompleted && streakValue >= 6) setShowCelebration(true);
    if (newCompleted) { setJustCompleted(true); setTimeout(() => setJustCompleted(false), 1500); }
  };

  return (
    <>
      <motion.div layout animate={justCompleted ? { scale: [1, 1.01, 1] } : {}} transition={{ duration: 0.25 }}>
        <Card className={`border-border/70 shadow-none ${habit.archived ? "opacity-60" : ""}`}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-2">
                <CardTitle className="text-base font-semibold">{name}</CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="capitalize">{habit.priority}</Badge>
                  <Badge variant="secondary" className="capitalize">{habit.type}</Badge>
                  <Badge variant="outline">Lv. {level}</Badge>
                  {xp > 0 && <Badge variant="secondary">{xp} XP</Badge>}
                </div>
              </div>
              <div className="flex shrink-0 gap-0.5">
                <Button size="icon" variant="ghost" className="size-8" onClick={() => onEdit(habit)} aria-label="Edit habit"><Edit className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => onDelete(habit.id)} aria-label="Delete habit"><Trash2 className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="size-8" onClick={() => onArchive(habit.id, !habit.archived)} aria-label={habit.archived ? "Unarchive habit" : "Archive habit"}><Archive className={`h-4 w-4 ${habit.archived ? "text-chart-4" : ""}`} /></Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {habit.description && <p className="line-clamp-2 text-sm text-muted-foreground">{habit.description}</p>}
            {habit.motivationQuote && <p className="rounded-md border border-border/60 bg-muted/20 p-3 text-xs text-muted-foreground italic">&quot;{habit.motivationQuote}&quot;</p>}
            {habit.badges && habit.badges.length > 0 && (
              <div className="flex items-center gap-1">
                {habit.badges.slice(0, 3).map((badge) => <AchievementBadge key={badge.id} badge={badge} size="sm" />)}
                {habit.badges.length > 3 && <span className="text-xs text-muted-foreground">+{habit.badges.length - 3} more</span>}
              </div>
            )}

            <HabitStreak streak={{ current: streakValue, longest: longestStreak }} />

            <div className="flex items-center justify-between border-t border-border/60 pt-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Today</span>
                {!completedToday && xpGain > 0 && <Badge variant="outline" className="text-[11px]">+{xpGain} XP</Badge>}
              </div>
              <Button size="sm" variant={completedToday ? "secondary" : "outline"} onClick={handleToggle}>
                <AnimatePresence mode="wait" initial={false}>
                  {completedToday ? (
                    <motion.span key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><Check className="h-4 w-4" />{habit.type === "maintain" ? "Done" : "Avoided"}</motion.span>
                  ) : (
                    <motion.span key="todo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><X className="h-4 w-4" />{habit.type === "maintain" ? "Mark done" : "Mark avoided"}</motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </div>

            <HabitProgress completedDates={habit.completedDates ?? []} type={habit.type} />
          </CardContent>
        </Card>
      </motion.div>

      {showCelebration && <StreakCelebration streak={streakValue + 1} isNewRecord={streakValue + 1 > longestStreak} onClose={() => setShowCelebration(false)} />}
    </>
  );
}