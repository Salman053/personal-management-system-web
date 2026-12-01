"use client";

import React from "react";
import { Check, Clock, AlertTriangle, Trophy, Gift, Mail } from "lucide-react";
import { Committee, CommitteeMember, CommitteePayment, CommitteePayout } from "@/types/committee";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface PaymentGridProps {
  committee: Committee;
  members: CommitteeMember[];
  payments: CommitteePayment[];
  payouts: CommitteePayout[];
  onCellClick: (member: CommitteeMember, monthNumber: number) => void;
  onPayoutClick: (monthNumber: number) => void;
  onLuckyDrawClick: (monthNumber: number) => void;
  onSendReminderClick?: (member: CommitteeMember, monthNumber: number) => void;
}

export function PaymentGrid({ committee, members, payments, payouts, onCellClick, onLuckyDrawClick, onSendReminderClick }: PaymentGridProps) {
  const monthsArray = Array.from({ length: committee.totalDurationMonths }, (_, i) => i + 1);

  const paymentMap = new Map<string, CommitteePayment>();
  payments.forEach((p) => paymentMap.set(`${p.memberId}_${p.monthNumber}`, p));

  const payoutMap = new Map<number, CommitteePayout>();
  payouts.forEach((p) => payoutMap.set(p.monthNumber, p));

  return (
    <div className="rounded-xl border border-border/70 bg-card shadow-none overflow-x-auto">
      <Table className="min-w-full text-sm">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="sticky left-0 z-10 w-[180px] bg-card font-medium">Member</TableHead>
            {monthsArray.map((mNum) => {
              const currentMonthDate = new Date(committee.startMonth);
              currentMonthDate.setMonth(currentMonthDate.getMonth() + (mNum - 1));
              const monthLabel = currentMonthDate.toLocaleDateString("en-US", { month: "short", year: "numeric" });
              const monthPayments = payments.filter((p) => p.monthNumber === mNum);
              const paidCount = monthPayments.filter((p) => p.status === "paid").length;
              const totalCollected = monthPayments.filter((p) => p.status === "paid").reduce((sum, p) => sum + (p.amountPaid || 0), 0);
              return (
                <TableHead key={mNum} className="min-w-[132px] border-l border-border/60 p-3 text-center align-top">
                  <div className="font-medium text-foreground">Month {mNum}</div>
                  <div className="text-[11px] text-muted-foreground">{monthLabel}</div>
                  <div className="mt-1 text-xs font-medium tabular-nums">{committee.currency} {totalCollected.toLocaleString()}</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">{paidCount}/{members.length} paid</div>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>

        <TableBody>
          <TableRow className="bg-muted/20 hover:bg-muted/20">
            <TableCell className="sticky left-0 z-10 bg-muted/20 font-medium">
              <div className="flex items-center gap-2"><Trophy className="h-4 w-4 text-muted-foreground" />Payout winner</div>
            </TableCell>
            {monthsArray.map((mNum) => {
              const payout = payoutMap.get(mNum);
              return (
                <TableCell key={mNum} className="border-l border-border/60 p-2 text-center">
                  {payout ? (
                    <div className="space-y-1">
                      <Badge variant="secondary" className="max-w-[120px] truncate">{payout.recipientName}</Badge>
                      <div className="text-[11px] text-muted-foreground tabular-nums">{committee.currency} {payout.netPayoutAmount.toLocaleString()}</div>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onLuckyDrawClick(mNum)}>
                      <Gift className="h-3.5 w-3.5" /> Draw
                    </Button>
                  )}
                </TableCell>
              );
            })}
          </TableRow>

          {members.length === 0 ? (
            <TableRow>
              <TableCell colSpan={committee.totalDurationMonths + 1} className="py-10 text-center text-sm text-muted-foreground">
                No members added yet. Add members to build your payment matrix.
              </TableCell>
            </TableRow>
          ) : (
            members.map((member) => (
              <TableRow key={member.id} className="hover:bg-muted/10">
                <TableCell className="sticky left-0 z-10 bg-card border-r border-border/60">
                  <div className="font-medium">{member.name}</div>
                  {member.phone && <div className="text-xs text-muted-foreground">{member.phone}</div>}
                </TableCell>
                {monthsArray.map((mNum) => {
                  const payment = paymentMap.get(`${member.id}_${mNum}`);
                  const status = payment ? payment.status : "pending";
                  return (
                    <TableCell key={mNum} className="cursor-pointer border-l border-border/60 p-2 text-center transition-colors hover:bg-muted/20" onClick={() => onCellClick(member, mNum)}>
                      <div className="flex flex-col items-center gap-1">
                        {status === "paid" ? (
                          <Badge variant="secondary" className="gap-1 text-[11px] text-chart-3"><Check className="h-3 w-3" />Paid</Badge>
                        ) : status === "late" ? (
                          <Badge variant="secondary" className="gap-1 text-[11px] text-destructive"><AlertTriangle className="h-3 w-3" />Late</Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1 text-[11px]"><Clock className="h-3 w-3" />Pending</Badge>
                        )}
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {committee.currency} {Number(payment ? payment.amountPaid : committee.monthlyContribution).toLocaleString()}
                        </span>
                        {status !== "paid" && member.email && onSendReminderClick && (
                          <button type="button" onClick={(e) => { e.stopPropagation(); onSendReminderClick(member, mNum); }} className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                            <Mail className="h-3 w-3" /> Remind
                          </button>
                        )}
                      </div>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}