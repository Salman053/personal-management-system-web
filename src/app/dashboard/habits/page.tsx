"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Target, TrendingUp, BarChart3, Flame, Star, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { habitService } from "@/services/habits";
import { Habit, HabitAnalytics } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HabitCard } from "@/components/habits/habit-card";
import { HabitDialog } from "@/components/habits/habit-dialog";
import { HabitCalendar } from "@/components/habits/habit-calendar";
import { HabitAnalyticsView } from "@/components/habits/habit-analytics";

const CATEGORY_OPTIONS = ["health", "fitness", "productivity", "learning", "mindfulness", "social", "creativity", "finance", "other"] as const;
const TYPE_OPTIONS = ["build", "quit", "maintain"] as const;

export default function HabitsPage() {
  const { habits } = useMainContext();
  const [analytics, setAnalytics] = useState<HabitAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [isHabitDialogOpen, setIsHabitDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    loadData();
     
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const analyticsData = await habitService.getHabitAnalytics();
      setAnalytics(analyticsData);
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Failed to load habit data");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCompletion = async (habitId: string, date: Date, completed: boolean) => {
    try {
      const habit = habits.find((h: Habit) => h.id === habitId);
      if (!habit) return;

      const dateString = date.toISOString().split("T")[0];
      await habitService.markHabitComplete(habitId, dateString, 0, "");

      if (completed) {
        const xpAmount =
          habit.difficulty === "easy" ? 10 : habit.difficulty === "medium" ? 20 : habit.difficulty === "hard" ? 30 : 50;
        const xpResult = await habitService.addXP(xpAmount, "", "habit_completion", habitId);
        toast.success(`+${xpAmount} XP for ${habit.name}`, {
          description: xpResult.levelUp ? `Level up! You're now level ${xpResult.newLevel}.` : undefined,
        });
      }

      await loadData();
    } catch (error) {
      console.error("Error updating habit:", error);
      toast.error("Failed to update habit");
    }
  };

  const handleEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setIsHabitDialogOpen(true);
  };

  const handleDeleteHabit = async (habitId: string) => {
    try {
      await habitService.deleteHabit(habitId);
      toast.success("Habit deleted");
      await loadData();
    } catch (error) {
      console.error("Error deleting habit:", error);
      toast.error("Failed to delete habit");
    }
  };

  const handleHabitSaved = async () => {
    setIsHabitDialogOpen(false);
    setEditingHabit(null);
    await loadData();
  };

  const filteredHabits = habits.filter((habit: Habit) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = habit.name.toLowerCase().includes(q) || habit.description?.toLowerCase().includes(q);
    const matchesCategory = filterCategory === "all" || habit.category === filterCategory;
    const matchesType = filterType === "all" || habit.type === filterType;
    return matchesSearch && matchesCategory && matchesType && habit.isActive;
  });

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits"
        description="Build consistency with clear daily tracking and progress insights."
        icon={<Target className="h-5 w-5" />}
        actions={
          <Button onClick={() => setIsHabitDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            New habit
          </Button>
        }
      />

      {analytics && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
          <StatCard label="Total habits" value={analytics.totalHabits} icon={<Target className="h-4 w-4" />} />
          <StatCard label="Completed today" value={analytics.completedToday} icon={<TrendingUp className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
          <StatCard label="Completion rate" value={`${Math.round((analytics.averageCompletionRate || 0) * 100)}%`} icon={<BarChart3 className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
          <StatCard label="Top streak" value={analytics.streakLeaderboard?.[0]?.streak ?? 0} icon={<Flame className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
          <StatCard label="Top habit" value={analytics.topPerformingHabits?.[0]?.name || "—"} icon={<Star className="h-4 w-4" />} tone="bg-primary/10 text-primary" />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-lg bg-muted/50 p-1">
          <TabsTrigger value="overview"><Target className="h-4 w-4" />Overview</TabsTrigger>
          <TabsTrigger value="calendar"><CalendarDays className="h-4 w-4" />Calendar</TabsTrigger>
          <TabsTrigger value="analytics"><BarChart3 className="h-4 w-4" />Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card className="border-border/70 shadow-none">
            <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search habits..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 md:w-[320px]">
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="All categories" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {CATEGORY_OPTIONS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="All types" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All types</SelectItem>
                    {TYPE_OPTIONS.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {filteredHabits.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {filteredHabits.map((habit: Habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  onEdit={handleEditHabit}
                  onDelete={handleDeleteHabit}
                  onToggle={handleToggleCompletion}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Target className="h-6 w-6" />}
              title="No habits found"
              description={
                searchTerm || filterCategory !== "all" || filterType !== "all"
                  ? "Try adjusting your search or filters."
                  : "Create your first habit to start tracking consistency."
              }
              action={
                !searchTerm && filterCategory === "all" && filterType === "all" ? (
                  <Button onClick={() => setIsHabitDialogOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Create habit
                  </Button>
                ) : undefined
              }
            />
          )}
        </TabsContent>

        <TabsContent value="calendar" className="space-y-4">
          <HabitCalendar habits={habits} onToggleCompletion={handleToggleCompletion} />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          {analytics && <HabitAnalyticsView analytics={analytics} habits={habits} />}
        </TabsContent>
      </Tabs>

      <HabitDialog
        open={isHabitDialogOpen}
        onOpenChange={setIsHabitDialogOpen}
        habit={editingHabit}
        onSave={handleHabitSaved}
      />
    </div>
  );
}
