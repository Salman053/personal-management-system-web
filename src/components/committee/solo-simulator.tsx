"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle, Circle, Target, TrendingUp, Calendar, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { Committee, CommitteePayment } from "@/types/committee";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SoloSimulatorProps {
  committee: Committee;
  payments: CommitteePayment[];
  onRecordMonthlyDeposit?: (monthNumber: number) => void | Promise<void>;
  onRemoveDeposit?: (payment_id: string, monthNumber: number) => void | Promise<void>;
  onRemoveAllDeposits?: () => void | Promise<void>;
}

export function SoloSimulator({ committee, payments, onRecordMonthlyDeposit, onRemoveDeposit, onRemoveAllDeposits }: SoloSimulatorProps) {
  const [customMonthly, setCustomMonthly] = useState(String(committee.monthlyContribution));
  const [customMonths, setCustomMonths] = useState(String(committee.totalDurationMonths));
  const [pendingMonth, setPendingMonth] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);

  const monthly = Number(customMonthly) || committee.monthlyContribution;
  const duration = Number(customMonths) || committee.totalDurationMonths;
  const totalTargetLumpSum = monthly * duration;

  const uniquePaidByMonth = useMemo(() => {
    const map = new Map<number, CommitteePayment>();
    payments.filter((p) => p.status === "paid").forEach((p) => {
      const existing = map.get(p.monthNumber);
      if (!existing) { map.set(p.monthNumber, p); return; }
      const existingTs = (existing as any).createdAt?.seconds ?? 0;
      const currentTs = (p as any).createdAt?.seconds ?? 0;
      if (currentTs < existingTs) map.set(p.monthNumber, p);
    });
    return map;
  }, [payments]);

  const paidMonthsCount = uniquePaidByMonth.size;
  const actualSavedAmount = Array.from(uniquePaidByMonth.values()).reduce((sum, p) => sum + (p.amountPaid || 0), 0);
  const duplicateMonths = useMemo(() => {
    const counts = new Map<number, number>();
    payments.filter((p) => p.status === "paid").forEach((p) => counts.set(p.monthNumber, (counts.get(p.monthNumber) || 0) + 1));
    return Array.from(counts.entries()).filter(([, count]) => count > 1).map(([m]) => m).sort((a, b) => a - b);
  }, [payments]);

  const progressPercentage = totalTargetLumpSum > 0 ? Math.min(100, Math.round((actualSavedAmount / totalTargetLumpSum) * 100)) : 0;

  const handleRecord = async (monthNumber: number) => {
    if (!onRecordMonthlyDeposit || pendingMonth !== null || uniquePaidByMonth.has(monthNumber)) return;
    setPendingMonth(monthNumber);
    try { await onRecordMonthlyDeposit(monthNumber); } finally { setPendingMonth(null); }
  };

  const handleRemove = async (paymentId: string, monthNumber: number) => {
    if (!onRemoveDeposit || pendingMonth !== null) return;
    setPendingMonth(monthNumber);
    try { await onRemoveDeposit(paymentId, monthNumber); } finally { setPendingMonth(null); }
  };

  const handleClearAll = async () => {
    if (!onRemoveAllDeposits || clearing) return;
    setClearing(true);
    try { await onRemoveAllDeposits(); } finally { setClearing(false); }
  };

  return (
    <div className="space-y-6">
      {duplicateMonths.length > 0 && (
        <div className="rounded-lg border border-chart-4/30 bg-chart-4/10 p-3 text-sm text-foreground">
          <strong>Duplicate deposits detected</strong> for month{duplicateMonths.length > 1 ? "s" : ""} {duplicateMonths.join(", ")}. Totals are de-duplicated below; remove extra entries if needed.
        </div>
      )}

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold"><Target className="h-4 w-4 text-muted-foreground" />Solo savings goal</CardTitle>
              <CardDescription>Track monthly deposits toward your target lump sum.</CardDescription>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3 sm:text-right">
              <p className="text-xs text-muted-foreground">Target lump sum</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{committee.currency} {totalTargetLumpSum.toLocaleString()}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium tabular-nums">{committee.currency} {actualSavedAmount.toLocaleString()} / {totalTargetLumpSum.toLocaleString()} ({progressPercentage}%)</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border/60 p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><TrendingUp className="h-3.5 w-3.5" />Monthly installment</div><p className="mt-1 font-semibold tabular-nums">{committee.currency} {monthly.toLocaleString()}</p></div>
            <div className="rounded-lg border border-border/60 p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Calendar className="h-3.5 w-3.5" />Duration</div><p className="mt-1 font-semibold tabular-nums">{duration} months</p></div>
            <div className="rounded-lg border border-border/60 p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />Completed deposits</div><p className="mt-1 font-semibold tabular-nums">{paidMonthsCount} of {duration}</p></div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Savings simulator</CardTitle>
          <CardDescription>Adjust values to project a different target.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="simMonthly">Monthly contribution ({committee.currency})</Label>
            <Input id="simMonthly" type="number" min="100" value={customMonthly} onChange={(e) => setCustomMonthly(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="simMonths">Period (months)</Label>
            <Input id="simMonths" type="number" min="1" max="120" value={customMonths} onChange={(e) => setCustomMonths(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Monthly deposit milestones</CardTitle>
              <CardDescription>Record or remove deposits for each month.</CardDescription>
            </div>
            {onRemoveAllDeposits && paidMonthsCount > 0 && (
              <Button size="sm" variant="outline" onClick={handleClearAll} disabled={clearing || pendingMonth !== null}>
                <XCircle className="h-4 w-4" /> {clearing ? "Clearing..." : `Clear all (${paidMonthsCount})`}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: duration }).map((_, idx) => {
              const mNum = idx + 1;
              const payment = uniquePaidByMonth.get(mNum);
              const isPaid = !!payment;
              const isPending = pendingMonth === mNum;
              const isBusy = pendingMonth !== null;
              return (
                <div key={mNum} className={`flex items-center justify-between rounded-lg border p-3 ${isPaid ? "border-chart-3/30 bg-chart-3/5" : "border-border/60"}`}>
                  <div className="flex items-center gap-2">
                    {isPaid ? <CheckCircle className="h-4 w-4 text-chart-3" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                    <div>
                      <p className="text-sm font-medium">Month {mNum}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{committee.currency} {monthly.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {isPaid && onRemoveDeposit && payment && (
                      <Button size="icon" variant="ghost" className="size-7 text-muted-foreground hover:text-destructive" title="Remove deposit" onClick={() => handleRemove(payment.id, mNum)} disabled={isBusy}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {onRecordMonthlyDeposit && (
                      <Button size="sm" variant={isPaid ? "ghost" : "outline"} className="h-7 px-2 text-xs" onClick={() => handleRecord(mNum)} disabled={isPaid || isBusy}>
                        {isPending ? "Saving..." : isPaid ? "Paid" : "Record"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}