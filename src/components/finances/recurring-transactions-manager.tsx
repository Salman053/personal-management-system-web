"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Edit, RefreshCw, PlayCircle, PauseCircle } from "lucide-react";
import { addWeeks, addMonths, addYears, format, startOfDay } from "date-fns";
import { toast } from "sonner";
import type { RecurringTransaction } from "@/types";
import { useAuth } from "@/contexts/auth-context";
import { recurringTransactionsService } from "@/services/recurring-transactions";
import { financeServices } from "@/services/transactions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { RecurringTransactionDialog } from "./recurring-transaction-dialog";

function nextByFrequency(date: Date, freq: RecurringTransaction["frequency"]) {
  if (freq === "weekly") return addWeeks(date, 1);
  if (freq === "yearly") return addYears(date, 1);
  return addMonths(date, 1);
}

export function RecurringTransactionsManager() {
  const { user } = useAuth();
  const [rules, setRules] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [deleting, setDeleting] = useState<RecurringTransaction | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try { setRules(await recurringTransactionsService.getRules()); }
    catch (e) { console.error(e); toast.error("Failed to load recurring rules"); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const dueRules = useMemo(() => {
    const today = startOfDay(new Date());
    return rules.filter((r) => r.active && startOfDay(new Date(r.nextDate)) <= today);
  }, [rules]);

  const stats = useMemo(() => ({
    active: rules.filter((r) => r.active).length,
    due: dueRules.length,
  }), [rules, dueRules]);

  const handleDelete = async () => {
    if (!deleting) return;
    try { await recurringTransactionsService.deleteRule(deleting.id); toast.success("Rule moved to trash"); setDeleting(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to delete rule"); }
  };

  const toggleActive = async (rule: RecurringTransaction) => {
    try { await recurringTransactionsService.updateRule(rule.id, { active: !rule.active } as any); await load(); }
    catch (e) { console.error(e); toast.error("Failed to update rule"); }
  };

  const generateDue = async () => {
    if (!user || dueRules.length === 0) return;
    setGenerating(true);
    try {
      for (const rule of dueRules) {
        await financeServices.createFinanceRecord({
          userId: user.uid,
          type: rule.type as any,
          category: rule.category as any,
          amount: rule.amount,
          currency: rule.currency,
          medium: rule.medium as any,
          description: rule.description || `Recurring: ${rule.category}`,
          counterparty: rule.counterparty || undefined,
          date: rule.nextDate,
        } as any);
        await recurringTransactionsService.updateRule(rule.id, { nextDate: nextByFrequency(new Date(rule.nextDate), rule.frequency) } as any);
      }
      toast.success(`Generated ${dueRules.length} transaction(s)`);
      await load();
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate some transactions");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <StatCard label="Active rules" value={stats.active} icon={<RefreshCw className="h-4 w-4" />} />
        <StatCard label="Due to generate" value={stats.due} icon={<RefreshCw className="h-4 w-4" />} tone={stats.due > 0 ? "bg-chart-4/10 text-chart-4" : "bg-chart-3/10 text-chart-3"} />
      </div>

      <div className="flex flex-wrap gap-2 justify-end">
        <Button variant="outline" onClick={generateDue} disabled={generating || stats.due === 0}><RefreshCw className="h-4 w-4" />{generating ? "Generating..." : `Generate due (${stats.due})`}</Button>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add rule</Button>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
      ) : rules.length === 0 ? (
        <EmptyState icon={<RefreshCw className="h-6 w-6" />} title="No recurring rules" description="Create rules for repeating income or expenses, then generate them when due." action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add rule</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2">
          {rules.map((r) => {
            const due = r.active && startOfDay(new Date(r.nextDate)) <= startOfDay(new Date());
            return (
              <Card key={r.id} className="border-border/70 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <CardTitle className="text-base font-semibold">{r.category}</CardTitle>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline">{r.type}</Badge>
                        <Badge variant="secondary" className="capitalize">{r.frequency}</Badge>
                        {due && <Badge variant="outline" className="text-chart-4 border-chart-4/30 bg-chart-4/10">Due</Badge>}
                        {!r.active && <Badge variant="outline">Paused</Badge>}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => toggleActive(r)} aria-label={r.active ? "Pause rule" : "Activate rule"}>{r.active ? <PauseCircle className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}</Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditing(r); setDialogOpen(true); }} aria-label="Edit rule"><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(r)} aria-label="Delete rule"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">{r.currency} {r.amount.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Next date</span><span>{format(new Date(r.nextDate), "MMM d, yyyy")}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Medium</span><span>{r.medium}</span></div>
                  {r.description && <p className="text-xs text-muted-foreground line-clamp-2">{r.description}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <RecurringTransactionDialog open={dialogOpen} onOpenChange={setDialogOpen} rule={editing} onSaved={load} />
      <ConfirmDialog open={!!deleting} destructive lockWhilePending onCancel={() => setDeleting(null)} onOpenChange={(o) => !o && setDeleting(null)} onConfirm={handleDelete} />
    </div>
  );
}