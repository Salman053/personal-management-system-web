"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { FinanceRecord } from "@/types/index";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
} from "recharts";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const tooltipStyle = {
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
};

interface FinancialChartsProps {
  transactions: FinanceRecord[];
  detailed?: boolean;
}

function formatRs(value: number) {
  return `Rs. ${Number(value).toLocaleString()}`;
}

export function FinancialCharts({ transactions, detailed = false }: FinancialChartsProps) {
  const monthlyData = transactions.reduce(
    (acc, transaction) => {
      const month = new Date(transaction.date).toLocaleDateString("en-US", { month: "short", year: "numeric" });
      if (!acc[month]) {
        acc[month] = { month, Income: 0, Expense: 0, Borrowed: 0, Lent: 0 };
      }
      const type = transaction.type as "Income" | "Expense" | "Borrowed" | "Lent";
      if (type in acc[month]) {
        acc[month][type] += Number(transaction.amount || 0);
      }
      return acc;
    },
    {} as Record<string, { month: string; Income: number; Expense: number; Borrowed: number; Lent: number }>
  );

  const monthlyChartData = Object.values(monthlyData)
    .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())
    .slice(-12);

  const expenseCategoryData = Object.entries(
    transactions
      .filter((t) => t.type === "Expense")
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0);
        return acc;
      }, {} as Record<string, number>)
  )
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  const incomeCategoryData = Object.entries(
    transactions
      .filter((t) => t.type === "Income")
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0);
        return acc;
      }, {} as Record<string, number>)
  )
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  let cumulative = 0;
  const netWorthData = monthlyChartData.map((month) => {
    const netWorth = month.Income - month.Expense + month.Lent - month.Borrowed;
    cumulative += netWorth;
    return { month: month.month, netWorth, cumulative };
  });

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Income vs expenses</CardTitle>
          <CardDescription>Monthly totals for the selected period.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)", opacity: 0.25 }} formatter={(value) => formatRs(Number(value))} />
                <Bar dataKey="Income" fill="var(--chart-3)" name="Income" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expense" fill="var(--chart-4)" name="Expenses" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Expenses by category</CardTitle>
          <CardDescription>Where your spending is concentrated.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            {expenseCategoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={92}
                    paddingAngle={3}
                    dataKey="amount"
                    stroke="var(--card)"
                    strokeWidth={3}
                  >
                    {expenseCategoryData.map((entry, index) => (
                      <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRs(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No expense data yet.</div>
            )}
          </div>
          {expenseCategoryData.length > 0 && (
            <div className="mt-2 space-y-2">
              {expenseCategoryData.slice(0, 5).map((item, index) => (
                <div key={item.category} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                    <span className="truncate text-muted-foreground">{item.category}</span>
                  </div>
                  <span className="font-medium tabular-nums">{formatRs(item.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {detailed && (
        <>
          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Net worth trend</CardTitle>
              <CardDescription>Cumulative net flow over time.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={netWorthData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRs(Number(value))} />
                    <Area type="monotone" dataKey="cumulative" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.12} name="Cumulative" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Income sources</CardTitle>
              <CardDescription>Top income categories.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {incomeCategoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={incomeCategoryData} layout="vertical" margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                      <XAxis type="number" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis dataKey="category" type="category" width={90} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRs(Number(value))} />
                      <Bar dataKey="amount" fill="var(--chart-3)" radius={[0, 4, 4, 0]} name="Amount" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No income data yet.</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Borrowed vs lent</CardTitle>
              <CardDescription>Track lending activity by month.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRs(Number(value))} />
                    <Bar dataKey="Borrowed" fill="var(--chart-4)" name="Borrowed" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Lent" fill="var(--chart-2)" name="Lent" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Monthly net cash flow</CardTitle>
              <CardDescription>Income minus expenses plus lending movement.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={netWorthData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRs(Number(value))} />
                    <Line type="monotone" dataKey="netWorth" stroke="var(--chart-1)" strokeWidth={2} dot={false} name="Net flow" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
