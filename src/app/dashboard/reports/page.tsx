"use client";

import { useEffect, useState } from "react";
import { format, subDays, subMonths, subYears } from "date-fns";
import { CalendarIcon, Download, TrendingUp, TrendingDown, DollarSign, Target, BookOpen, CheckCircle, BarChart3 } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { useAuth } from "@/contexts/auth-context";
import { useMainContext } from "@/contexts/app-context";
import { generateReport, exportReportData, type ReportData } from "@/services/reports";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import ReportsLoading from "./loading";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tooltipStyle = { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

export default function ReportsPage() {
  const { user } = useAuth();
  const { projects, finances, habits, projectPayments, learning } = useMainContext();
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({ from: subMonths(new Date(), 3), to: new Date() });
  const [showCalendar, setShowCalendar] = useState(false);

  const loadReport = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await generateReport(projects, projectPayments, habits, learning, finances, user.uid, dateRange.from, dateRange.to);
      setReportData(data);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, dateRange]);

  const handleQuickDateRange = (range: string) => {
    const today = new Date();
    if (range === "7d") setDateRange({ from: subDays(today, 7), to: today });
    if (range === "30d") setDateRange({ from: subDays(today, 30), to: today });
    if (range === "3m") setDateRange({ from: subMonths(today, 3), to: today });
    if (range === "1y") setDateRange({ from: subYears(today, 1), to: today });
  };

  const handleExport = (value: "csv" | "json") => {
    if (reportData) exportReportData(reportData, value);
  };

  if (loading) return <ReportsLoading />;
  if (!reportData) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Review performance across finances, projects, habits, and learning."
        icon={<BarChart3 className="h-5 w-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {["7d", "30d", "3m", "1y"].map((range) => (
                <Button key={range} variant="outline" size="sm" onClick={() => handleQuickDateRange(range)}>
                  {range}
                </Button>
              ))}
            </div>
            <Popover open={showCalendar} onOpenChange={setShowCalendar}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="justify-start font-normal">
                  <CalendarIcon className="h-4 w-4" />
                  {format(dateRange.from, "MMM dd")} - {format(dateRange.to, "MMM dd")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="range"
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range) => {
                    if (range?.from && range?.to) {
                      setDateRange({ from: range.from, to: range.to });
                      setShowCalendar(false);
                    }
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            <Select onValueChange={handleExport}>
              <SelectTrigger className="w-[140px]">
                <Download className="h-4 w-4" />
                <SelectValue placeholder="Export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">Export CSV</SelectItem>
                <SelectItem value="json">Export JSON</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total revenue" value={`Rs. ${reportData.projects.revenue.toLocaleString()}`} hint={`Net Rs. ${Math.abs(reportData.finances.netIncome).toLocaleString()}`} icon={<DollarSign className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="Active projects" value={reportData.projects.inProgress} hint={`${reportData.projects.total} total`} icon={<Target className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Habit completion" value={`${reportData.habits.averageCompletion.toFixed(1)}%`} hint={`${reportData.habits.totalHabits} habits`} icon={<CheckCircle className="h-4 w-4" />} tone="bg-chart-1/10 text-chart-1" />
        <StatCard label="Learning progress" value={`${reportData.learning.progressPercentage.toFixed(1)}%`} hint={`${reportData.learning.completedTopics}/${reportData.learning.totalTopics} topics`} icon={<BookOpen className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-lg bg-muted/50 p-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="finances">Finances</TabsTrigger>
          <TabsTrigger value="habits">Habits</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Financial trend</CardTitle><CardDescription>Monthly earnings vs expenses.</CardDescription></CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={reportData.finances.monthlyTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(value) => `Rs. ${Number(value).toLocaleString()}`} />
                      <Legend />
                      <Area type="monotone" dataKey="earnings" stroke="var(--chart-3)" fill="var(--chart-3)" fillOpacity={0.15} name="Earnings" />
                      <Area type="monotone" dataKey="expenses" stroke="var(--chart-4)" fill="var(--chart-4)" fillOpacity={0.12} name="Expenses" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Habit completion</CardTitle><CardDescription>Daily completion rate over time.</CardDescription></CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={reportData.habits.completionTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(value) => format(new Date(value), "MMM dd")} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={(value) => format(new Date(value), "MMM dd, yyyy")} formatter={(value) => `${Number(value).toFixed(1)}%`} />
                      <Line type="monotone" dataKey="completion" stroke="var(--chart-1)" strokeWidth={2} dot={false} name="Completion" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="finances" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Income vs expenses</CardTitle><CardDescription>Monthly comparison.</CardDescription></CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.finances.monthlyTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(value) => `Rs. ${Number(value).toLocaleString()}`} />
                      <Legend />
                      <Bar dataKey="earnings" fill="var(--chart-3)" name="Earnings" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" fill="var(--chart-4)" name="Expenses" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Financial summary</CardTitle><CardDescription>Current period totals.</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Total earnings</span><span className="font-medium tabular-nums">Rs. {reportData.finances.totalEarnings.toLocaleString()}</span></div>
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Total expenses</span><span className="font-medium tabular-nums">Rs. {reportData.finances.totalExpenses.toLocaleString()}</span></div>
                <div className="flex items-center justify-between border-t border-border/60 pt-3"><span className="text-sm font-medium">Net income</span><Badge variant={reportData.finances.netIncome >= 0 ? "secondary" : "destructive"}>Rs. {reportData.finances.netIncome.toLocaleString()}</Badge></div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="habits" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Completion trend</CardTitle><CardDescription>Habit completion rate.</CardDescription></CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={reportData.habits.completionTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(value) => format(new Date(value), "dd")} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={(value) => format(new Date(value), "MMM dd")} formatter={(value) => `${Number(value).toFixed(1)}%`} />
                      <Line type="monotone" dataKey="completion" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Habits overview</CardTitle><CardDescription>Current statistics.</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Total habits</span><span className="font-medium tabular-nums">{reportData.habits.totalHabits}</span></div>
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Average completion</span><span className="font-medium tabular-nums">{reportData.habits.averageCompletion.toFixed(1)}%</span></div>
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Longest streak</span><span className="font-medium tabular-nums">{reportData.habits.longestStreak} days</span></div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="projects" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Project status</CardTitle><CardDescription>Current project distribution.</CardDescription></CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: "Completed", value: reportData.projects.completed },
                          { name: "In progress", value: reportData.projects.inProgress },
                          { name: "Other", value: Math.max(0, reportData.projects.total - reportData.projects.completed - reportData.projects.inProgress) },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={92}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="var(--card)"
                        strokeWidth={3}
                      >
                        {[0, 1, 2].map((index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Revenue summary</CardTitle><CardDescription>Project financial overview.</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Total revenue</span><span className="font-medium tabular-nums">Rs. {reportData.projects.revenue.toLocaleString()}</span></div>
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Pending payments</span><span className="font-medium tabular-nums">Rs. {reportData.projects.pending.toLocaleString()}</span></div>
                <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Completion rate</span><span className="font-medium tabular-nums">{reportData.projects.total > 0 ? ((reportData.projects.completed / reportData.projects.total) * 100).toFixed(1) : 0}%</span></div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
