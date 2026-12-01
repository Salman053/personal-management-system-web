"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectPayment } from "@/types";
import { ActionMenu } from "../ui/action-menu";

interface PaymentTableProps {
  payments: ProjectPayment[];
  loading: boolean;
  onEdit: (payment: ProjectPayment) => void;
  onDelete: (payment: ProjectPayment) => void;
}

export function PaymentTable({ payments, loading, onEdit, onDelete }: PaymentTableProps) {
  if (loading) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex h-32 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
        </CardContent>
      </Card>
    );
  }

  if (payments.length === 0) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="py-12 text-center">
          <p className="font-medium">No payments found</p>
          <p className="mt-1 text-sm text-muted-foreground">Add your first payment to get started.</p>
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
                <TableHead>Date</TableHead>
                <TableHead>Medium</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="text-muted-foreground">{new Date(payment.date).toLocaleDateString()}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{payment.medium || "—"}</Badge></TableCell>
                  <TableCell>
                    <div className="max-w-[240px] truncate" title={payment.description}>{payment.description || "—"}</div>
                  </TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize">{payment.category || "—"}</Badge></TableCell>
                  <TableCell className="text-right font-medium tabular-nums">Rs. {Number(payment.amount || 0).toLocaleString()}</TableCell>
                  <TableCell>
                    <ActionMenu item={payment} onEdit={() => onEdit(payment)} onDelete={() => onDelete(payment)} />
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