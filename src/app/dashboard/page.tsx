"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays, format, isToday } from "date-fns";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckSquare,
  DollarSign,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useMainContext } from "@/contexts/app-context";
import { subscriptionsService } from "@/services/subscriptions";
import { contactsService } from "@/services/contacts";
import {
  FinanceRecord,
  Habit,
  LearningItem,
  Project,
  ProjectPayment,
  Contact,
  Reminder,
  SubTask,
  Subscription,
  Task,
} from "@/types";
import { ProjectTask } from "@/components/task/task-board";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/auth-context";

const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const chartTooltipStyle = {
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
} as const;

const formatPKR = (value: number) =>
  `PKR ${new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(value)}`;

export default function AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [upcomingSubscriptions, setUpcomingSubscriptions] = useState<Subscription[]>([]);
  const [upcomingBirthdays, setUpcomingBirthdays] = useState<{ contact: Contact; date: Date; days: number }[]>([]);
  const router = useRouter();

  const { user } = useAuth();

  console.log(user)
  useEffect(() => {
    subscriptionsService.getSubscriptions()
      .then((subs) => {
        const now = new Date();
        setUpcomingSubscriptions(
          subs
            .filter((s) => s.status === "active")
            .filter((s) => differenceInCalendarDays(new Date(s.nextRenewalDate), now) <= 14)
            .slice(0, 4)
        );
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    contactsService.getContacts()
      .then((contacts) => {
        const now = new Date();
        const upcoming = contacts
          .filter((c) => c.birthday)
          .map((c) => {
            const b = new Date(c.birthday as Date);
            const next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
            if (differenceInCalendarDays(next, now) < 0) next.setFullYear(now.getFullYear() + 1);
            return { contact: c, date: next, days: differenceInCalendarDays(next, now) };
          })
          .filter((x) => x.days <= 30)
          .sort((a, b) => a.days - b.days)
          .slice(0, 4);
        setUpcomingBirthdays(upcoming);
      })
      .catch(() => { });
  }, []);
  const {
    loading,
    error,
    projects,
    projectPayments,
    habits,
    habitEntries,
    finances,
    dailyTaskSubTask,
    dailyTasks,
    learning,
    reminders,
    projectTasks,
  }: {
    loading: boolean;
    error: any;
    projects: Project[];
    projectPayments: ProjectPayment[];
    habits: Habit[];
    habitEntries: any[];
    finances: FinanceRecord[];
    dailyTaskSubTask: SubTask[];
    dailyTasks: Task[];
    learning: LearningItem[];
    reminders: Reminder[];
    projectTasks: ProjectTask[];
  } = useMainContext();

  const analytics = useMemo(() => {
    if (loading) return null;

    const totalIncome = finances
      .filter((f) => f.type === "Income")
      .reduce((sum, f) => sum + Number(f.amount), 0);
    const totalExpenses = finances
      .filter((f) => f.type === "Expense")
      .reduce((sum, f) => sum + Number(f.amount), 0);
    const totalLent = finances
      .filter((f) => f.type === "Lent")
      .reduce((sum, f) => sum + Number(f.amount), 0);
    const totalBorrowed = finances
      .filter((f) => f.type === "Borrowed")
      .reduce((sum, f) => sum + Number(f.amount), 0);
    const netWorth = totalIncome - totalExpenses + totalBorrowed - totalLent;

    const activeProjects = projects.filter((p) => p.status === "active").length;
    const completedProjects = projects.filter((p) => p.status === "completed").length;
    const totalProjectRevenue = projects.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    const totalAdvanceAmount = projects.reduce((sum, p) => sum + (Number(p.advanceAmount) || 0), 0);
    const totalPayments = projectPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const pendingPayments = totalProjectRevenue - (totalAdvanceAmount + totalPayments);

    const completedDailyTasks = dailyTasks?.filter((t) => t.status === "completed").length || 0;
    const totalDailyTasks = dailyTasks?.length || 0;
    const completedProjectTasks = projectTasks.filter((t) => t.status === "completed").length;
    const totalProjectTasks = projectTasks?.length || 0;
    const overallTaskCompletion =
      totalDailyTasks + totalProjectTasks > 0
        ? Math.round(((completedDailyTasks + completedProjectTasks) / (totalDailyTasks + totalProjectTasks)) * 100)
        : 0;

    const entryDate = (e: any) => e?.date?.toDate?.() || new Date(e.date);
    const completedToday = habitEntries.filter((e) => e.completed && isToday(entryDate(e))).length;
    const totalCompleted = habitEntries.filter((e) => e.completed).length;
    const avgCompletionRate =
      habits.length > 0 ? Math.min(100, Math.round((totalCompleted / Math.max(1, habits.length * 14)) * 100)) : 0;

    const avgLearningProgress =
      learning.length > 0 ? Math.round(learning.reduce((sum, l) => sum + (l?.progress || 0), 0) / learning.length) : 0;
    const completedLearning = learning?.filter((l) => l?.completed).length || 0;

    const monthlyFinances = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      const monthName = date.toLocaleDateString("en", { month: "short" });
      const monthFinances = finances.filter((f) => {
        const financeDate = new Date(f.date);
        return financeDate.getMonth() === date.getMonth() && financeDate.getFullYear() === date.getFullYear();
      });
      const income = monthFinances.filter((f) => f.type === "Income").reduce((sum, f) => sum + Number(f.amount), 0);
      const expense = monthFinances.filter((f) => f.type === "Expense").reduce((sum, f) => sum + Number(f.amount), 0);
      return { month: monthName, income, expense, profit: income - expense };
    });

    const taskDistribution = [
      { type: "Daily", count: totalDailyTasks, completed: completedDailyTasks },
      { type: "Project", count: totalProjectTasks, completed: completedProjectTasks },
      {
        type: "Subtasks",
        count: dailyTaskSubTask.length,
        completed: dailyTaskSubTask.filter((s) => s.isCompleted).length,
      },
    ];

    const pendingReminders = reminders.filter((r) => r.status === "scheduled").length;
    const dueTodayTasks = dailyTasks.filter((t) => t.status !== "completed").slice(0, 5);
    const activeProjectItems = projects.filter((p) => p.status === "active").slice(0, 4);

    return {
      totalIncome,
      totalExpenses,
      netWorth,
      activeProjects,
      completedProjects,
      totalProjectRevenue,
      pendingPayments,
      overallTaskCompletion,
      completedToday,
      avgCompletionRate,
      avgLearningProgress,
      completedLearning,
      monthlyFinances,
      taskDistribution,
      totalDailyTasks,
      totalProjectTasks,
      completedDailyTasks,
      completedProjectTasks,
      pendingReminders,
      dueTodayTasks,
      activeProjectItems,
    };
  }, [finances, projects, dailyTasks, projectTasks, dailyTaskSubTask, habits, habitEntries, learning, reminders, loading, projectPayments]);

  const weeklyReview = useMemo(() => {
    const now = new Date();
    const inLast7Days = (d: any) => {
      const date = d instanceof Date ? d : d?.toDate?.() ? d.toDate() : new Date(d);
      const diff = differenceInCalendarDays(now, date);
      return diff >= 0 && diff < 7;
    };
    const income = finances.filter((f) => f.type === "Income" && inLast7Days(f.date)).reduce((s, f) => s + Number(f.amount || 0), 0);
    const expenses = finances.filter((f) => f.type === "Expense" && inLast7Days(f.date)).reduce((s, f) => s + Number(f.amount || 0), 0);
    const tasksCompleted = dailyTasks.filter((t) => t.status === "completed" && inLast7Days(t.completedAt || t.updatedAt || t.createdAt)).length;
    const habitCheckins = habitEntries.filter((e: any) => e.completed && inLast7Days(e.date?.toDate?.() || e.date)).length;
    return { income, expenses, tasksCompleted, habitCheckins };
  }, [finances, dailyTasks, habitEntries]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="max-w-md border-border/70 shadow-none">
          <CardContent className="space-y-4 p-6 text-center">
            <p className="text-sm text-destructive">Could not load dashboard data: {String(error)}</p>
            <Button onClick={() => window.location.reload()} variant="outline">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!analytics) return null;

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`${todayLabel}. A clear view of your tasks, finances, projects, and habits.`}
        actions={
          <Button variant="outline" onClick={() => router.push("/dashboard/reports")}>
            View reports
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Net worth"
          value={formatPKR(analytics.netWorth)}
          hint={`Income ${formatPKR(analytics.totalIncome)} · Expenses ${formatPKR(analytics.totalExpenses)}`}
          icon={<DollarSign className="h-4 w-4" />}
          tone="bg-primary/10 text-primary"
        />
        <StatCard
          label="Active projects"
          value={analytics.activeProjects}
          hint={`${analytics.completedProjects} completed · ${formatPKR(analytics.pendingPayments)} pending`}
          icon={<Briefcase className="h-4 w-4" />}
          tone="bg-chart-2/10 text-chart-2"
        />
        <StatCard
          label="Task completion"
          value={`${analytics.overallTaskCompletion}%`}
          hint={`${analytics.completedDailyTasks + analytics.completedProjectTasks} completed across daily and project tasks`}
          icon={<CheckSquare className="h-4 w-4" />}
          tone="bg-chart-3/10 text-chart-3"
        />
        <StatCard
          label="Habits today"
          value={`${analytics.completedToday}/${habits.length}`}
          hint={`${analytics.avgCompletionRate}% average completion`}
          icon={<Target className="h-4 w-4" />}
          tone="bg-chart-4/10 text-chart-4"
          onClick={() => router.push("/dashboard/habit-dashboard")}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              Financial trend
            </CardTitle>
            <CardDescription>Income and expenses over the last six months.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.monthlyFinances} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-4)" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="var(--chart-4)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ stroke: "var(--border)" }} />
                  <Area type="monotone" dataKey="income" stroke="var(--chart-1)" fill="url(#incomeFill)" strokeWidth={2} name="Income" />
                  <Area type="monotone" dataKey="expense" stroke="var(--chart-4)" fill="url(#expenseFill)" strokeWidth={2} name="Expenses" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
              Needs attention
            </CardTitle>
            <CardDescription>Quick items worth checking today.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <p className="text-xs text-muted-foreground">Pending reminders</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{analytics.pendingReminders}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <p className="text-xs text-muted-foreground">Learning progress</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{analytics.avgLearningProgress}%</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">Open daily tasks</p>
              {analytics.dueTodayTasks.length > 0 ? (
                analytics.dueTodayTasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
                    <span className="truncate text-sm">{task.title}</span>
                    <Badge variant="outline" className="shrink-0 capitalize">
                      {task.status || "open"}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No open daily tasks.</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">Upcoming renewals</p>
              {upcomingSubscriptions.length > 0 ? (
                upcomingSubscriptions.map((sub) => {
                  const days = differenceInCalendarDays(new Date(sub.nextRenewalDate), new Date());
                  return (
                    <div key={sub.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm">{sub.name}</p>
                        <p className="text-xs text-muted-foreground">{format(new Date(sub.nextRenewalDate), "MMM d")}</p>
                      </div>
                      <Badge variant="outline" className="shrink-0">{days <= 0 ? "Today" : `${days}d`}</Badge>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">No renewals in the next 14 days.</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">Upcoming birthdays</p>
              {upcomingBirthdays.length > 0 ? (
                upcomingBirthdays.map(({ contact, date, days }) => (
                  <div key={contact.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm">{contact.name}</p>
                      <p className="text-xs text-muted-foreground">{format(date, "MMM d")}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0">{days === 0 ? "Today" : `${days}d`}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No birthdays in the next 30 days.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-lg bg-muted/50 p-1">
          {["overview", "finances", "projects", "habits", "learning", "tasks"].map((tab) => (
            <TabsTrigger key={tab} value={tab} className="capitalize">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border-border/70 shadow-none lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Monthly cash flow</CardTitle>
                <CardDescription>Compare income and expenses by month.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.monthlyFinances} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "var(--muted)", opacity: 0.25 }} />
                      <Bar dataKey="income" fill="var(--chart-1)" name="Income" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" fill="var(--chart-4)" name="Expenses" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  Work distribution
                </CardTitle>
                <CardDescription>Where your tracked work sits.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.taskDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={88}
                        paddingAngle={3}
                        dataKey="count"
                        stroke="var(--card)"
                        strokeWidth={3}
                      >
                        {analytics.taskDistribution.map((entry, index) => (
                          <Cell key={entry.type} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={chartTooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {analytics.taskDistribution.map((item, index) => (
                    <div key={item.type} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                        <span className="text-muted-foreground">{item.type}</span>
                      </div>
                      <span className="font-medium tabular-nums">{item.completed}/{item.count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Weekly review</CardTitle>
              <CardDescription>Your last 7 days at a glance.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Income (7 days)</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">{formatPKR(weeklyReview.income)}</p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Expenses (7 days)</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">{formatPKR(weeklyReview.expenses)}</p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Tasks completed</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">{weeklyReview.tasksCompleted}</p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Habit check-ins</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">{weeklyReview.habitCheckins}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="finances" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard label="Total income" value={formatPKR(analytics.totalIncome)} icon={<DollarSign className="h-4 w-4" />} tone="bg-chart-1/10 text-chart-1" />
            <StatCard label="Total expenses" value={formatPKR(analytics.totalExpenses)} icon={<DollarSign className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
            <StatCard label="Project revenue" value={formatPKR(analytics.totalProjectRevenue)} icon={<Briefcase className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
            <StatCard label="Pending payments" value={formatPKR(analytics.pendingPayments)} icon={<CalendarClock className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
          </div>
          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Income vs expenses</CardTitle>
              <CardDescription>Monthly comparison for the last six months.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthlyFinances} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "var(--muted)", opacity: 0.25 }} />
                    <Bar dataKey="income" fill="var(--chart-1)" name="Income" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" fill="var(--chart-4)" name="Expenses" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {analytics.activeProjectItems.map((project) => {
              const paymentsForProject = projectPayments.filter((pp) => pp.projectId === project.id);
              const totalPaid = paymentsForProject.reduce((sum, pp) => sum + Number(pp.amount), 0) + Number(project.advanceAmount || 0);
              const progress = Number(project.totalAmount) > 0 ? Math.min(100, Math.round((totalPaid / Number(project.totalAmount)) * 100)) : 0;
              return (
                <Card key={project.id} className="border-border/70 shadow-none">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base font-semibold">{project.title}</CardTitle>
                        <CardDescription>{project.clientName || "Personal project"}</CardDescription>
                      </div>
                      <Badge variant="outline" className="capitalize">{project.status}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Payment progress</span>
                      <span className="font-medium tabular-nums">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Paid {formatPKR(totalPaid)}</span>
                      <span>Total {formatPKR(Number(project.totalAmount) || 0)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {analytics.activeProjectItems.length === 0 && (
            <Card className="border-border/70 shadow-none">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">No active projects.</CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="habits" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {habits.slice(0, 6).map((habit) => (
              <Card key={habit.id} className="border-border/70 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-base font-semibold">
                      <span className="mr-2">{habit.icon}</span>
                      {habit.name}
                    </CardTitle>
                    <Badge variant="outline" className="capitalize">{habit.type}</Badge>
                  </div>
                  {habit.description && <CardDescription className="line-clamp-2">{habit.description}</CardDescription>}
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="rounded-md bg-muted px-2 py-1 capitalize">{habit.category}</span>
                    <span className="rounded-md bg-muted px-2 py-1 capitalize">{habit.frequency}</span>
                    <span className="rounded-md bg-muted px-2 py-1 capitalize">{habit.priority}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {habits.length === 0 && (
            <Card className="border-border/70 shadow-none">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">No habits tracked yet.</CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="learning" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {learning?.slice(0, 6).map((item) => (
              <Card key={item.id} className="border-border/70 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate">{item.title}</span>
                    </CardTitle>
                    <Badge variant={item.completed ? "default" : "outline"}>{item.completed ? "Completed" : item.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium tabular-nums">{item.progress || 0}%</span>
                  </div>
                  <Progress value={item.progress || 0} className="h-2" />
                </CardContent>
              </Card>
            ))}
          </div>
          {(!learning || learning.length === 0) && (
            <Card className="border-border/70 shadow-none">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">No learning items yet.</CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {analytics.taskDistribution.map((taskGroup) => {
              const completionRate = taskGroup.count > 0 ? Math.round((taskGroup.completed / taskGroup.count) * 100) : 0;
              return (
                <Card key={taskGroup.type} className="border-border/70 shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">{taskGroup.type} tasks</CardTitle>
                    <CardDescription>
                      {taskGroup.completed}/{taskGroup.count} completed
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Completion rate</span>
                      <span className="font-medium tabular-nums">{completionRate}%</span>
                    </div>
                    <Progress value={completionRate} className="h-2" />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
