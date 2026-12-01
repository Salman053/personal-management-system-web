"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { FinanceRecord } from "@/types/index";
import { ActionMenu } from "../ui/action-menu";

interface TransactionsTableProps {
  transactions: FinanceRecord[];
  loading: boolean;
  onEdit: (transaction: FinanceRecord) => void;
  onDelete: (transactionId: string) => void;
}

function formatDate(value?: string | Date) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function amountClass(type: string) {
  return type === "Income" || type === "Lent" ? "text-chart-3" : "text-chart-4";
}

function formatAmount(amount: number, type: string) {
  const formatted = `Rs. ${Number(amount || 0).toLocaleString()}`;
  if (type === "Income" || type === "Lent") return `+${formatted}`;
  if (type === "Expense" || type === "Borrowed") return `-${formatted}`;
  return formatted;
}

export function TransactionsTable({ transactions, loading, onEdit, onDelete }: TransactionsTableProps) {
  if (loading) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex h-40 items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!transactions?.length) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="py-12 text-center">
          <h3 className="text-base font-medium text-foreground">No transactions found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Add a transaction or adjust your filters.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 shadow-none">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-6">Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Counterparty</TableHead>
                <TableHead>Medium</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-[56px] pr-6"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell className="pl-6 text-muted-foreground">{formatDate(transaction.date)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{transaction.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal">{transaction.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[240px] truncate text-sm" title={transaction.description || ""}>
                      {transaction.description || "—"}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{transaction.counterparty || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{transaction.medium || "—"}</TableCell>
                  <TableCell className={`text-right font-medium tabular-nums ${amountClass(transaction.type)}`}>
                    {formatAmount(Number(transaction.amount), transaction.type)}
                  </TableCell>
                  <TableCell className="pr-6">
                    <ActionMenu
                      item={transaction}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      editLabel="Edit transaction"
                      deleteLabel="Delete"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
