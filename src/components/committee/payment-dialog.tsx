"use client";

import React, { useEffect, useState } from "react";
import { CommitteePayment, PaymentStatus, PaymentMethod } from "@/types/committee";
import { Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "../ui/date-input";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName: string;
  monthNumber: number;
  expectedAmount: number;
  currency: string;
  existingPayment?: CommitteePayment | null;
  onSave: (data: { status: PaymentStatus; amountPaid: number; paymentDate: string; paymentMethod: PaymentMethod; notes?: string; penaltyApplied?: number }) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export function PaymentDialog({ open, onOpenChange, memberName, monthNumber, expectedAmount, currency, existingPayment, onSave, onDelete }: PaymentDialogProps) {
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState<PaymentStatus>("paid");
  const [amountPaid, setAmountPaid] = useState(String(expectedAmount));
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().substring(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("bank_transfer");
  const [notes, setNotes] = useState("");
  const [penaltyApplied, setPenaltyApplied] = useState("0");

  useEffect(() => {
    if (existingPayment) {
      setStatus(existingPayment.status);
      setAmountPaid(String(existingPayment.amountPaid ?? expectedAmount));
      setPaymentDate(existingPayment.paymentDate || new Date().toISOString().substring(0, 10));
      setPaymentMethod(existingPayment.paymentMethod || "bank_transfer");
      setNotes(existingPayment.notes || "");
      setPenaltyApplied(String(existingPayment.penaltyApplied || 0));
    } else {
      setStatus("paid");
      setAmountPaid(String(expectedAmount));
      setPaymentDate(new Date().toISOString().substring(0, 10));
      setPaymentMethod("bank_transfer");
      setNotes("");
      setPenaltyApplied("0");
    }
  }, [existingPayment, open, expectedAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave({ status, amountPaid: Number(amountPaid) || 0, paymentDate, paymentMethod, notes: notes.trim(), penaltyApplied: Number(penaltyApplied) || 0 });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription><span className="font-medium text-foreground">{memberName}</span>, Month {monthNumber}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as PaymentStatus)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="late">Late</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amountPaid">Amount ({currency})</Label>
              <Input id="amountPaid" type="number" min="0" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} required />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="paymentDate">Date</Label>
              <DateInput id="paymentDate" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Method</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank transfer</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="easypaisa">EasyPaisa</SelectItem>
                  <SelectItem value="jazzcash">JazzCash</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {status === "late" && (
            <div className="space-y-2">
              <Label htmlFor="penalty">Penalty / late fee ({currency})</Label>
              <Input id="penalty" type="number" min="0" value={penaltyApplied} onChange={(e) => setPenaltyApplied(e.target.value)} />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="paymentNotes">Notes</Label>
            <Textarea id="paymentNotes" placeholder="Reference or transaction ID" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            {existingPayment && onDelete ? (
              <Button type="button" variant="destructive" className="sm:mr-auto" disabled={deleting || loading} onClick={async () => { setDeleting(true); try { await onDelete(); onOpenChange(false); } finally { setDeleting(false); } }}>
                <Trash2 className="h-4 w-4" /> {deleting ? "Removing..." : "Remove payment"}
              </Button>
            ) : <div />}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={loading || deleting}>{loading ? "Saving..." : "Save payment"}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}