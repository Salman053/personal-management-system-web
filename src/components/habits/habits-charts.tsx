"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { Habit } from "@/types";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

interface HabitsChartsProps { habits: Habit[] }

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tooltipStyle = { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

const habitName = (h: Habit) => h.title || h.name;
const currentStreakOf = (h: Habit) => {
  if (typeof h.streak === "number") return h.streak;
  if (h.streak && typeof h.streak === "object") return (h.streak as any).current ?? 0;
  return h.stats?.streakData?.currentStreak ?? 0;
};
const completedDatesOf = (h: Habit) => h.completedDates ?? [];

export function HabitsCharts({ habits }: HabitsChartsProps) {
  const streakData = habits.map((habit) => ({ name: habitName(habit).length > 15 ? habitName(habit).slice(0, 15) + "..." : habitName(habit), streak: currentStreakOf(habit) })).sort((a, b) => b.streak - a.streak).slice(0, 10);

  const completionRateData = habits.map((habit) => {
    const last30Days = Array.from({ length: 30 }, (_, i) => { const date = new Date(); date.setDate(date.getDate() - i); date.setHours(0, 0, 0, 0); return date; });
    const completedInLast30 = last30Days.filter((date) => completedDatesOf(habit).some((completedDate) => { const cd = new Date(completedDate); cd.setHours(0, 0, 0, 0); return cd.getTime() === date.getTime(); })).length;
    return { name: habitName(habit).length > 15 ? habitName(habit).slice(0, 15) + "..." : habitName(habit), rate: Math.round((completedInLast30 / 30) * 100) };
  }).sort((a, b) => b.rate - a.rate);

  const typeDistribution = [
    { name: "Maintain", value: habits.filter((h) => h.type === "maintain").length },
    { name: "Quit", value: habits.filter((h) => h.type === "quit").length },
    { name: "Build", value: habits.filter((h) => h.type === "build").length },
  ].filter((item) => item.value > 0);

  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - i));
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
    const totalHabits = habits.length;
    const completedHabits = habits.filter((habit) => completedDatesOf(habit).some((completedDate) => { const cd = new Date(completedDate); cd.setHours(0, 0, 0, 0); const d = new Date(date); d.setHours(0, 0, 0, 0); return cd.getTime() === d.getTime(); })).length;
    return { day: dayName, percentage: totalHabits > 0 ? Math.round((completedHabits / totalHabits) * 100) : 0 };
  });

  if (habits.length === 0) {
    return <Card className="border-border/70 shadow-none"><CardContent className="py-14 text-center"><p className="font-medium">No data to display</p><p className="mt-1 text-sm text-muted-foreground">Start tracking habits to see analytics.</p></CardContent></Card>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Current streaks</CardTitle><CardDescription>Top habits by streak length.</CardDescription></CardHeader>
        <CardContent><div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={streakData} layout="vertical" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} /><XAxis type="number" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><YAxis dataKey="name" type="category" width={90} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value} days`, "Streak"]} /><Bar dataKey="streak" fill="var(--chart-1)" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div></CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Completion rates (30 days)</CardTitle><CardDescription>Recent completion by habit.</CardDescription></CardHeader>
        <CardContent><div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={completionRateData} layout="vertical" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} /><XAxis type="number" domain={[0, 100]} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><YAxis dataKey="name" type="category" width={90} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, "Completion"]} /><Bar dataKey="rate" fill="var(--chart-3)" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div></CardContent>
      </Card>

      {typeDistribution.length > 0 && (
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Habit types</CardTitle><CardDescription>Build, maintain, and quit distribution.</CardDescription></CardHeader>
          <CardContent><div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={typeDistribution} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value" stroke="var(--card)" strokeWidth={3} label={({ name, value, percent }) => `${name}: ${value} (${((percent || 0) * 100).toFixed(0)}%)`}><Tooltip contentStyle={tooltipStyle} />{typeDistribution.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}</Pie></PieChart></ResponsiveContainer></div></CardContent>
        </Card>
      )}

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Weekly progress</CardTitle><CardDescription>Completion rate over the last 7 days.</CardDescription></CardHeader>
        <CardContent><div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={weeklyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} /><XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, "Completion"]} /><Line type="monotone" dataKey="percentage" stroke="var(--chart-1)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></CardContent>
      </Card>
    </div>
  );
}