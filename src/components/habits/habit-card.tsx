"use client";

import { useState } from "react";
import { Check, X, Flame, Target, TrendingUp, Calendar, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Habit, HabitStats } from "@/types/index";
import { ActionMenu } from "../ui/action-menu";

interface HabitCardProps {
  habit: Habit;
  completedToday?: boolean;
  stats?: HabitStats;
  onToggle: (habitId: string, date: Date, completed: boolean) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habitId: string) => void;
  onArchive?: (habitId: string, archived: boolean) => void;
}

export function HabitCard({ habit, completedToday, stats, onToggle, onEdit, onDelete }: HabitCardProps) {
  const [isCompleting, setIsCompleting] = useState(false);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const handleToggleToday = async () => {
    setIsCompleting(true);
    try {
      await Promise.resolve(onToggle(habit.id, today, !completedToday));
    } finally {
      setIsCompleting(false);
    }
  };

  const currentStreak = stats?.streakData.currentStreak || 0;
  const longestStreak = stats?.streakData.longestStreak || 0;
  const completionRate = stats?.completionRate || 0;
  const xpReward = habit.difficulty === "expert" ? 50 : habit.difficulty === "hard" ? 30 : habit.difficulty === "medium" ? 20 : 10;

  return (
    <Card className={cn("border-border/70 shadow-none transition-colors", completedToday && "bg-muted/20")}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xl leading-none" aria-hidden="true">{habit.icon}</span>
              <CardTitle className="truncate text-base font-semibold">{habit.name}</CardTitle>
              {completedToday && (
                <Badge variant="secondary" className="shrink-0 text-[11px]">
                  +{xpReward} XP
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="capitalize">{habit.priority}</Badge>
              <Badge variant="outline" className="capitalize">{habit.type}</Badge>
              <Badge variant="secondary" className="capitalize">{habit.category}</Badge>
            </div>
          </div>
          <ActionMenu onDelete={onDelete} onEdit={onEdit} item={habit} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {habit.description && <p className="line-clamp-2 text-sm text-muted-foreground">{habit.description}</p>}

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5" />
              Streak
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-lg font-semibold tabular-nums">{currentStreak}</span>
              <span className="text-xs text-muted-foreground">/ best {longestStreak}</span>
            </div>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrendingUp className="h-3.5 w-3.5" />
              Completion
            </div>
            <div className="mt-1 text-lg font-semibold tabular-nums">{Math.round(completionRate * 100)}%</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Progress</span>
            <span className="tabular-nums">{Math.round(completionRate * 100)}%</span>
          </div>
          <Progress value={completionRate * 100} className="h-2" />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Today</span>
            {currentStreak >= (habit.streakTarget || 7) && (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <Star className="h-3 w-3" /> Goal
              </Badge>
            )}
          </div>

          <Button
            size="sm"
            variant={completedToday ? "secondary" : "outline"}
            onClick={handleToggleToday}
            disabled={isCompleting}
          >
            {isCompleting ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : completedToday ? (
              <>
                <Check className="h-4 w-4" />
                {habit.type === "quit" ? "Avoided" : "Done"}
              </>
            ) : (
              <>
                {habit.type === "quit" ? <X className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                {habit.type === "quit" ? "Mark avoided" : "Mark done"}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
