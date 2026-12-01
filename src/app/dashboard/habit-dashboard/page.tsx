"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Calendar, Flame, Target, TrendingUp, Award, BarChart3 } from "lucide-react";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isToday } from "date-fns";
import { cn } from "@/lib/utils";
import { useMainContext } from "@/contexts/app-context";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";

interface HabitDashboardProps {
  className?: string;
}

export default function HabitDashboard({ className }: HabitDashboardProps) {
  const { habitEntries, userXP, habits } = useMainContext();
  const today = new Date();
  const weekStart = startOfWeek(today);
  const weekEnd = endOfWeek(today);
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const calculateStreak = (habitId: string) => {
    const filteredEntries = habitEntries
      ?.filter((entry: any) => entry.habitId === habitId && entry.completed)
      .sort((a: any, b: any) => {
        const dateA = a.date?.toDate?.() || new Date(a.date);
        const dateB = b.date?.toDate?.() || new Date(b.date);
        return dateB.getTime() - dateA.getTime();
      });

    let streak = 0;
    let currentDate = new Date();
    for (const entry of filteredEntries || []) {
      const entryDate = entry.date?.toDate?.() || new Date(entry.date);
      const daysDiff = Math.floor((currentDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24));
      if (daysDiff === streak) {
        streak++;
        currentDate = entryDate;
      } else {
        break;
      }
    }
    return streak;
  };

  const todayEntries = habitEntries.filter((entry: any) => {
    const entryDate = entry.date?.toDate?.() || new Date(entry.date);
    return isToday(entryDate) && entry.completed;
  });

  const weeklyEntries = habitEntries.filter((entry: any) => {
    const entryDate = entry.date?.toDate?.() || new Date(entry.date);
    return entryDate >= weekStart && entryDate <= weekEnd && entry.completed;
  });

  const totalXP = userXP.reduce((sum: number, xp: any) => sum + (xp.amount || 0), 0);
  const todayXP = userXP
    .filter((xp: any) => {
      const xpDate = xp.createdAt?.toDate?.() || new Date(xp.createdAt);
      return isToday(xpDate);
    })
    .reduce((sum: number, xp: any) => sum + (xp.amount || 0), 0);

  const dailyHabitsCount = habits.filter((h: any) => h.frequency === "daily").length || 1;
  const bestStreak = Math.max(0, ...habits.map((h: any) => calculateStreak(h.id)));

  return (
    <div className={cn("space-y-6", className)}>
      <PageHeader
        title="Habit Dashboard"
        description="A focused view of streaks, weekly consistency, and habit progress."
        icon={<BarChart3 className="h-5 w-5" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today&apos;s progress" value={todayEntries.length} hint={`of ${habits.filter((h: any) => h.frequency === "daily").length} daily habits`} icon={<Target className="h-4 w-4" />} />
        <StatCard label="Weekly completions" value={weeklyEntries.length} hint="This week" icon={<Calendar className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Total XP" value={totalXP} hint={`+${todayXP} today`} icon={<Award className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Best streak" value={bestStreak} hint="days in a row" icon={<Flame className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">This week&apos;s progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const dayEntries = habitEntries.filter((entry: any) => {
                const entryDate = entry.date?.toDate?.() || new Date(entry.date);
                return format(entryDate, "yyyy-MM-dd") === format(day, "yyyy-MM-dd") && entry.completed;
              });
              const completionRate = (dayEntries.length / dailyHabitsCount) * 100;
              return (
                <div key={day.toISOString()} className="text-center">
                  <div className="text-xs font-medium text-muted-foreground">{format(day, "EEE")}</div>
                  <div className="mt-1 text-sm">{format(day, "d")}</div>
                  <div
                    className={cn(
                      "mx-auto mt-2 flex size-9 items-center justify-center rounded-full text-xs font-medium",
                      isToday(day) && "ring-2 ring-ring ring-offset-2 ring-offset-background",
                      completionRate === 100
                        ? "bg-chart-3 text-primary-foreground"
                        : completionRate >= 50
                          ? "bg-chart-2 text-primary-foreground"
                          : completionRate > 0
                            ? "bg-chart-4 text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                    )}
                  >
                    {dayEntries.length}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            Habit progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {habits.map((habit: any) => {
            const streak = calculateStreak(habit.id);
            const todayCompleted = todayEntries.some((entry: any) => entry.habitId === habit.id);
            const weeklyCompletions = weeklyEntries.filter((entry: any) => entry.habitId === habit.id).length;
            const weeklyTarget = habit.frequency === "daily" ? 7 : habit.targetCount || 1;
            const progress = Math.min(100, (weeklyCompletions / weeklyTarget) * 100);
            return (
              <div key={habit.id} className="space-y-2 rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium">{habit.name}</span>
                    {todayCompleted && <Badge variant="secondary" className="shrink-0">Done today</Badge>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
                    <Flame className="h-4 w-4" />
                    <span className="tabular-nums">{streak}</span>
                  </div>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Weekly progress</span>
                  <span className="tabular-nums">{weeklyCompletions}/{weeklyTarget}</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            );
          })}
          {habits.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No habits to show yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
