"use client";

import React, { useEffect, useState } from "react";
import { CommitteeMember, CommitteePayout, CommitteeDrawMechanism } from "@/types/committee";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "../ui/date-input";

interface PayoutRecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  monthNumber: number;
  expectedTotalPayout: number;
  currency: string;
  drawMechanism: CommitteeDrawMechanism;
  members: CommitteeMember[];
  existingPayout?: CommitteePayout | null;
  onSave: (data: { recipientId: string; recipientName: string; grossAmount: number; commissionBidded?: number; netPayoutAmount: number; payoutDate: string; notes?: string }) => Promise<void>;
}

export function PayoutRecordDialog({ open, onOpenChange, monthNumber, expectedTotalPayout, currency, drawMechanism, members, existingPayout, onSave }: PayoutRecordDialogProps) {
  const [loading, setLoading] = useState(false);
  const [recipientId, setRecipientId] = useState("");
  const [grossAmount, setGrossAmount] = useState(String(expectedTotalPayout));
  const [commissionBidded, setCommissionBidded] = useState("0");
  const [payoutDate, setPayoutDate] = useState(new Date().toISOString().substring(0, 10));
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (existingPayout) {
      setRecipientId(existingPayout.recipientId || "");
      setGrossAmount(String(existingPayout.grossAmount || expectedTotalPayout));
      setCommissionBidded(String(existingPayout.commissionBidded || 0));
      setPayoutDate(existingPayout.payoutDate || new Date().toISOString().substring(0, 10));
      setNotes(existingPayout.notes || "");
    } else {
      setRecipientId(members[0]?.id || "");
      setGrossAmount(String(expectedTotalPayout));
      setCommissionBidded("0");
      setPayoutDate(new Date().toISOString().substring(0, 10));
      setNotes("");
    }
  }, [existingPayout, open, expectedTotalPayout, members]);

  const grossNum = Number(grossAmount) || 0;
  const commNum = Number(commissionBidded) || 0;
  const netPayoutAmount = Math.max(0, grossNum - commNum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId) return;
    const selectedMember = members.find((m) => m.id === recipientId);
    setLoading(true);
    try {
      await onSave({ recipientId, recipientName: selectedMember?.name || "Unknown member", grossAmount: grossNum, commissionBidded: commNum, netPayoutAmount, payoutDate, notes: notes.trim() });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payout, Month {monthNumber}</DialogTitle>
          <DialogDescription>Select the recipient and confirm payout amounts.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Recipient</Label>
            <Select value={recipientId} onValueChange={setRecipientId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select member" /></SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.name}{m.payoutMonthAssigned ? ` (Month ${m.payoutMonthAssigned})` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="grossAmount">Gross pool ({currency})</Label>
              <Input id="grossAmount" type="number" min="0" value={grossAmount} onChange={(e) => setGrossAmount(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payoutDate">Payout date</Label>
              <DateInput id="payoutDate" type="date" value={payoutDate} onChange={(e) => setPayoutDate(e.target.value)} required />
            </div>
          </div>

          {drawMechanism === "bidding" && (
            <div className="space-y-2">
              <Label htmlFor="commission">Bidded commission / discount ({currency})</Label>
              <Input id="commission" type="number" min="0" value={commissionBidded} onChange={(e) => setCommissionBidded(e.target.value)} />
            </div>
          )}

          <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
            <p className="text-xs text-muted-foreground">Net payout</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{currency} {netPayoutAmount.toLocaleString()}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payoutNotes">Notes</Label>
            <Textarea id="payoutNotes" placeholder="Optional payout notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={loading || !recipientId}>{loading ? "Saving..." : "Record payout"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}