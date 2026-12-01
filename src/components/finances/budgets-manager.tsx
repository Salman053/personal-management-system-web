"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Edit, Wallet } from "lucide-react";
import { toast } from "sonner";
import type { Budget, FinanceRecord } from "@/types";
import { useAuth } from "@/contexts/auth-context";
import { useMainContext } from "@/contexts/app-context";
import { budgetsService } from "@/services/budgets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { BudgetDialog } from "./budget-dialog";

export function BudgetsManager() {
  const { user } = useAuth();
  const { finances = [] } = useMainContext();
  const now = new Date();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try { setBudgets(await budgetsService.getBudgets()); }
    catch (e) { console.error(e); toast.error("Failed to load budgets"); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthBudgets = useMemo(() => budgets.filter((b) => b.month === month && b.year === year), [budgets, month, year]);

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    (finances as FinanceRecord[]).forEach((f) => {
      if (f.type !== "Expense") return;
      const d = new Date(f.date);
      if (d.getMonth() + 1 !== month || d.getFullYear() !== year) return;
      const cat = f.category || "Other Expense";
      map[cat] = (map[cat] || 0) + Number(f.amount || 0);
    });
    return map;
  }, [finances, month, year]);

  const totals = useMemo(() => {
    const budgeted = monthBudgets.reduce((s, b) => s + Number(b.amount || 0), 0);
    const spent = monthBudgets.reduce((s, b) => s + (spentByCategory[b.category] || 0), 0);
    const over = monthBudgets.filter((b) => (spentByCategory[b.category] || 0) > b.amount).length;
    return { budgeted, spent, over };
  }, [monthBudgets, spentByCategory]);

  const handleDelete = async () => {
    if (!deleting) return;
    try { await budgetsService.deleteBudget(deleting.id); toast.success("Budget moved to trash"); setDeleting(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to delete budget"); }
  };

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 1 + i);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <StatCard label="Budgeted" value={`Rs. ${totals.budgeted.toLocaleString()}`} icon={<Wallet className="h-4 w-4" />} />
        <StatCard label="Spent (budgeted categories)" value={`Rs. ${totals.spent.toLocaleString()}`} icon={<Wallet className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Over budget" value={totals.over} icon={<Wallet className="h-4 w-4" />} tone={totals.over > 0 ? "bg-destructive/10 text-destructive" : "bg-chart-3/10 text-chart-3"} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{months.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add budget</Button>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
      ) : monthBudgets.length === 0 ? (
        <EmptyState icon={<Wallet className="h-6 w-6" />} title="No budgets for this month" description="Set category budgets to track spending against limits." action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add budget</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2">
          {monthBudgets.map((b) => {
            const spent = spentByCategory[b.category] || 0;
            const pct = b.amount > 0 ? Math.min((spent / b.amount) * 100, 100) : 0;
            const over = spent > b.amount;
            return (
              <Card key={b.id} className="border-border/70 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <CardTitle className="text-base font-semibold">{b.category}</CardTitle>
                      <p className="text-xs text-muted-foreground">{b.currency} {spent.toLocaleString()} / {b.currency} {b.amount.toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {over && <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">Over</Badge>}
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditing(b); setDialogOpen(true); }} aria-label="Edit budget"><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(b)} aria-label="Delete budget"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Progress value={pct} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{Math.round((spent / Math.max(b.amount, 1)) * 100)}% used</span>
                    <span>{over ? `${b.currency} ${(spent - b.amount).toLocaleString()} over` : `${b.currency} ${(b.amount - spent).toLocaleString()} left`}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <BudgetDialog open={dialogOpen} onOpenChange={setDialogOpen} budget={editing} onSaved={load} />
      <ConfirmDialog open={!!deleting} destructive lockWhilePending onCancel={() => setDeleting(null)} onOpenChange={(o) => !o && setDeleting(null)} onConfirm={handleDelete} />
    </div>
  );
}