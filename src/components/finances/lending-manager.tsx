"use client";

import { memo } from "react";
import { format, isAfter } from "date-fns";
import { Plus, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatCard } from "@/components/shared/stat-card";
import type { FinanceRecord, TransactionType } from "@/types/index";
import { ActionMenu } from "../ui/action-menu";

interface LendingManagerProps {
  transactions: FinanceRecord[];
  onEdit: (transaction: FinanceRecord) => void;
  onDelete: (transactionId: string) => void;
  onAdd: (type: TransactionType) => void;
}

function statusBadge(status?: string, dueDate?: string | Date) {
  if (status === "Paid") {
    return <Badge variant="secondary" className="gap-1"><CheckCircle className="h-3 w-3" />Paid</Badge>;
  }
  if (dueDate && isAfter(new Date(), new Date(dueDate))) {
    return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" />Overdue</Badge>;
  }
  return <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" />Pending</Badge>;
}

function LendingTable({
  title,
  rows,
  amountClass,
  onEdit,
  onDelete,
}: {
  title: string;
  rows: FinanceRecord[];
  amountClass: string;
  onEdit: (t: FinanceRecord) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-6">Counterparty</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Medium</TableHead>
                <TableHead className="w-[56px] pr-6"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="pl-6 font-medium">{transaction.counterparty || "—"}</TableCell>
                    <TableCell className={`font-medium tabular-nums ${amountClass}`}>Rs. {Number(transaction.amount || 0).toLocaleString()}</TableCell>
                    <TableCell className="text-muted-foreground">{format(new Date(transaction.date), "MMM dd, yyyy")}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {transaction.dueDate ? format(new Date(transaction.dueDate), "MMM dd, yyyy") : "—"}
                    </TableCell>
                    <TableCell>{statusBadge(transaction.status, transaction.dueDate as any)}</TableCell>
                    <TableCell className="text-muted-foreground">{transaction.medium}</TableCell>
                    <TableCell className="pr-6">
                      <ActionMenu item={transaction} onDelete={onDelete} onEdit={onEdit} />
                    </TableCell>
                  </TableRow>
                ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">No records.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function LendingManager({ transactions, onEdit, onDelete, onAdd }: LendingManagerProps) {
  const lentTransactions = transactions.filter((t) => t.type === "Lent");
  const borrowedTransactions = transactions.filter((t) => t.type === "Borrowed");
  const totalLent = lentTransactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalBorrowed = borrowedTransactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const pendingLent = lentTransactions.filter((t) => t.status !== "Paid");
  const pendingBorrowed = borrowedTransactions.filter((t) => t.status !== "Paid");
  const overdueCount = [...pendingLent, ...pendingBorrowed].filter(
    (t) => t.dueDate && isAfter(new Date(), new Date(t.dueDate))
  ).length;
  const net = totalLent - totalBorrowed;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total lent" value={`Rs. ${totalLent.toLocaleString()}`} hint={`${pendingLent.length} pending`} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Total borrowed" value={`Rs. ${totalBorrowed.toLocaleString()}`} hint={`${pendingBorrowed.length} pending`} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Net position" value={`Rs. ${Math.abs(net).toLocaleString()}`} hint={net >= 0 ? "You are owed" : "You owe"} tone={net >= 0 ? "bg-chart-3/10 text-chart-3" : "bg-destructive/10 text-destructive"} />
        <StatCard label="Overdue" value={overdueCount} hint="Needs attention" tone={overdueCount > 0 ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onAdd("Lent" as TransactionType)} size="sm">
          <Plus className="h-4 w-4" />
          Record lent
        </Button>
        <Button onClick={() => onAdd("Borrowed" as TransactionType)} size="sm" variant="outline">
          <Plus className="h-4 w-4" />
          Record borrowed
        </Button>
      </div>

      <LendingTable title="Money lent" rows={lentTransactions} amountClass="text-chart-2" onEdit={onEdit} onDelete={onDelete} />
      <LendingTable title="Money borrowed" rows={borrowedTransactions} amountClass="text-chart-4" onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

export default memo(LendingManager);
