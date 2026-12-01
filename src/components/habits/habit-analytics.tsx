"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Area, AreaChart } from "recharts";
import { TrendingUp, Target, Clock, Trophy, Flame, BarChart3, Activity } from "lucide-react";
import type { HabitAnalytics, Habit } from "@/types/index";

interface HabitAnalyticsViewProps {
  analytics: HabitAnalytics;
  habits: Habit[];
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tooltipStyle = { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

export function HabitAnalyticsView({ analytics }: HabitAnalyticsViewProps) {
  const completionRate = Math.round((analytics.averageCompletionRate || 0) * 100);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-border/70 shadow-none"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Target className="h-4 w-4" /></div><div><p className="text-2xl font-semibold tabular-nums">{analytics.totalHabits}</p><p className="text-xs text-muted-foreground">Total habits</p></div></div></CardContent></Card>
        <Card className="border-border/70 shadow-none"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-lg bg-chart-3/10 text-chart-3"><Activity className="h-4 w-4" /></div><div><p className="text-2xl font-semibold tabular-nums">{analytics.activeHabits}</p><p className="text-xs text-muted-foreground">Active habits</p></div></div></CardContent></Card>
        <Card className="border-border/70 shadow-none"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2"><TrendingUp className="h-4 w-4" /></div><div><p className="text-2xl font-semibold tabular-nums">{completionRate}%</p><p className="text-xs text-muted-foreground">Avg completion</p></div></div></CardContent></Card>
        <Card className="border-border/70 shadow-none"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-lg bg-chart-4/10 text-chart-4"><Clock className="h-4 w-4" /></div><div><p className="text-2xl font-semibold tabular-nums">{analytics.completedToday}</p><p className="text-xs text-muted-foreground">Completed today</p></div></div></CardContent></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base font-semibold"><BarChart3 className="h-4 w-4 text-muted-foreground" />Progress overview</CardTitle><CardDescription>Weekly and monthly completion.</CardDescription></CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="mb-2 flex justify-between text-sm"><span className="text-muted-foreground">Weekly progress</span><span className="font-medium tabular-nums">{Math.round((analytics.weeklyProgress || 0) * 100)}%</span></div>
              <Progress value={(analytics.weeklyProgress || 0) * 100} className="h-2" />
            </div>
            <div>
              <div className="mb-2 flex justify-between text-sm"><span className="text-muted-foreground">Monthly progress</span><span className="font-medium tabular-nums">{Math.round((analytics.monthlyProgress || 0) * 100)}%</span></div>
              <Progress value={(analytics.monthlyProgress || 0) * 100} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base font-semibold"><Flame className="h-4 w-4 text-muted-foreground" />Streak leaderboard</CardTitle><CardDescription>Top habits by current streak.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {analytics.streakLeaderboard?.slice(0, 5).map((item, index) => (
              <div key={item.habit.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{index + 1}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.habit.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{item.habit.category}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="shrink-0 tabular-nums">{item.streak} days</Badge>
              </div>
            ))}
            {!analytics.streakLeaderboard?.length && <p className="py-6 text-center text-sm text-muted-foreground">No streak data yet.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Category breakdown</CardTitle><CardDescription>Habits by category.</CardDescription></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.categoryBreakdown || []} cx="50%" cy="50%" outerRadius={84} innerRadius={54} paddingAngle={3} dataKey="count" stroke="var(--card)" strokeWidth={3}>
                    {(analytics.categoryBreakdown || []).map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Completion by hour</CardTitle><CardDescription>When completions happen.</CardDescription></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.timeAnalysis || []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="hour" tickFormatter={(h) => `${h}:00`} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(h) => `${h}:00`} />
                  <Area type="monotone" dataKey="completions" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base font-semibold"><Trophy className="h-4 w-4 text-muted-foreground" />Top performing habits</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(analytics.topPerformingHabits || []).map((habit) => (
              <div key={habit.id} className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
                <span className="text-xl">{habit.icon}</span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{habit.name}</p><p className="text-xs capitalize text-muted-foreground">{habit.category}</p></div>
                <Badge variant="secondary">Strong</Badge>
              </div>
            ))}
            {!analytics.topPerformingHabits?.length && <p className="py-4 text-center text-sm text-muted-foreground">No data yet.</p>}
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base font-semibold"><Target className="h-4 w-4 text-muted-foreground" />Needs attention</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(analytics.strugglingHabits || []).map((habit) => (
              <div key={habit.id} className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
                <span className="text-xl">{habit.icon}</span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{habit.name}</p><p className="text-xs capitalize text-muted-foreground">{habit.category}</p></div>
                <Badge variant="outline">Focus</Badge>
              </div>
            ))}
            {!analytics.strugglingHabits?.length && <p className="py-4 text-center text-sm text-muted-foreground">No data yet.</p>}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Mood vs completion rate</CardTitle><CardDescription>Completion rate by mood score.</CardDescription></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.moodCorrelation || []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mood" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => `${Math.round(v * 100)}%`} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${Math.round(Number(value) * 100)}%`, "Completion rate"]} />
                <Bar dataKey="completionRate" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}