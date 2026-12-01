"use client";

import React, { useEffect, useState } from "react";
import { CommitteeMember } from "@/types/committee";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Shuffle, CheckCircle2, RotateCw } from "lucide-react";

interface LuckyDrawModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  monthNumber: number;
  currency: string;
  totalPoolAmount: number;
  eligibleMembers: CommitteeMember[];
  onSelectWinner: (member: CommitteeMember) => Promise<void>;
}

export function LuckyDrawModal({ open, onOpenChange, monthNumber, currency, totalPoolAmount, eligibleMembers, onSelectWinner }: LuckyDrawModalProps) {
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentDisplayMember, setCurrentDisplayMember] = useState<CommitteeMember | null>(null);
  const [winner, setWinner] = useState<CommitteeMember | null>(null);
  const [isSavingWinner, setIsSavingWinner] = useState(false);

  useEffect(() => {
    if (open) {
      setWinner(null);
      setIsSpinning(false);
      setCurrentDisplayMember(eligibleMembers[0] || null);
    }
  }, [open, eligibleMembers]);

  const handleStartDraw = () => {
    if (eligibleMembers.length === 0 || isSpinning) return;
    setIsSpinning(true);
    setWinner(null);
    let counter = 0;
    const totalSteps = 35;
    const interval = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * eligibleMembers.length);
      setCurrentDisplayMember(eligibleMembers[randomIndex]);
      counter++;
      if (counter >= totalSteps) {
        clearInterval(interval);
        const finalWinner = eligibleMembers[Math.floor(Math.random() * eligibleMembers.length)];
        setCurrentDisplayMember(finalWinner);
        setWinner(finalWinner);
        setIsSpinning(false);
      }
    }, 100);
  };

  const handleConfirmWinner = async () => {
    if (!winner) return;
    setIsSavingWinner(true);
    try {
      await onSelectWinner(winner);
      onOpenChange(false);
    } finally {
      setIsSavingWinner(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-center sm:text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Trophy className="h-6 w-6" /></div>
          <DialogTitle>Month {monthNumber} lucky draw</DialogTitle>
          <DialogDescription>Prize pool: <span className="font-medium text-foreground">{currency} {totalPoolAmount.toLocaleString()}</span></DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className={`rounded-xl border p-8 text-center ${winner ? "border-chart-3/40 bg-chart-3/5" : "border-border/70 bg-muted/20"}`}>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {winner ? "Winner selected" : isSpinning ? "Spinning..." : "Ready to draw"}
            </p>
            {eligibleMembers.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">All members have already received payouts.</p>
            ) : (
              <div className="min-h-[64px] space-y-1">
                <p className={`text-2xl font-semibold ${winner ? "text-chart-3" : ""}`}>{currentDisplayMember?.name || "—"}</p>
                {currentDisplayMember?.phone && <p className="text-xs text-muted-foreground">{currentDisplayMember.phone}</p>}
              </div>
            )}
          </div>

          <div className="flex justify-center">
            <Badge variant="outline">{eligibleMembers.length} eligible member{eligibleMembers.length === 1 ? "" : "s"}</Badge>
          </div>

          {!winner ? (
            <Button onClick={handleStartDraw} disabled={isSpinning || eligibleMembers.length === 0} className="w-full">
              {isSpinning ? <><RotateCw className="h-4 w-4 animate-spin" />Spinning...</> : <><Shuffle className="h-4 w-4" />Draw winner</>}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleStartDraw} disabled={isSavingWinner} className="flex-1"><RotateCw className="h-4 w-4" />Spin again</Button>
              <Button onClick={handleConfirmWinner} disabled={isSavingWinner} className="flex-1"><CheckCircle2 className="h-4 w-4" />{isSavingWinner ? "Assigning..." : "Confirm winner"}</Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}