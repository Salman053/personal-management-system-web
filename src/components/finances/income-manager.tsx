"use client";

import { Plus } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatCard } from "@/components/shared/stat-card";
import type { FinanceRecord, TransactionType } from "@/types/index";
import { ActionMenu } from "../ui/action-menu";

interface IncomeManagerProps {
  transactions: FinanceRecord[];
  onEdit: (transaction: FinanceRecord) => void;
  onDelete: (transactionId: string) => void;
  onAdd: (type: TransactionType) => void;
}

export function IncomeManager({ transactions, onEdit, onDelete, onAdd }: IncomeManagerProps) {
  const incomeTransactions = transactions.filter((t) => t.type === "Income");
  const totalIncome = incomeTransactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const monthlyIncome = incomeTransactions
    .filter((t) => {
      const d = new Date(t.date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const incomeByCategory = incomeTransactions.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <StatCard label="Total income" value={`Rs. ${totalIncome.toLocaleString()}`} hint="All time" tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="This month" value={`Rs. ${monthlyIncome.toLocaleString()}`} hint={format(new Date(), "MMMM yyyy")} tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="Income sources" value={Object.keys(incomeByCategory).length} hint="Categories with income" />
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
          <CardTitle className="text-base font-semibold">Income by category</CardTitle>
          <Button onClick={() => onAdd("Income" as TransactionType)} size="sm">
            <Plus className="h-4 w-4" />
            Add income
          </Button>
        </CardHeader>
        <CardContent>
          {Object.keys(incomeByCategory).length > 0 ? (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {Object.entries(incomeByCategory)
                .sort(([, a], [, b]) => b - a)
                .map(([category, amount]) => (
                  <div key={category} className="rounded-lg border border-border/60 bg-muted/20 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{category}</p>
                      <p className="font-semibold tabular-nums text-chart-3">Rs. {amount.toLocaleString()}</p>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {incomeTransactions.filter((t) => t.category === category).length} transactions
                    </p>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No income records yet.</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Recent income</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Medium</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[56px] pr-6"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incomeTransactions
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="pl-6 text-muted-foreground">{format(new Date(transaction.date), "MMM dd, yyyy")}</TableCell>
                      <TableCell className="max-w-[240px] truncate">{transaction.description || "—"}</TableCell>
                      <TableCell><Badge variant="outline">{transaction.category}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{transaction.medium}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums text-chart-3">+Rs. {Number(transaction.amount).toLocaleString()}</TableCell>
                      <TableCell className="pr-6"><ActionMenu item={transaction} onDelete={onDelete} onEdit={onEdit} /></TableCell>
                    </TableRow>
                  ))}
                {incomeTransactions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">No income transactions.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
