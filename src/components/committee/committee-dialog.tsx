"use client";

import React, { useEffect, useState } from "react";
import { Committee, CommitteeMode, CommitteeDrawMechanism } from "@/types/committee";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, User } from "lucide-react";
import DateInput from "../ui/date-input";
import { cn } from "@/lib/utils";

interface CommitteeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  committee?: Committee | null;
  onSave: (data: Partial<Committee>) => Promise<void>;
}

export function CommitteeDialog({ open, onOpenChange, committee, onSave }: CommitteeDialogProps) {
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<CommitteeMode>("group");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [monthlyContribution, setMonthlyContribution] = useState("10000");
  const [currency, setCurrency] = useState("PKR");
  const [totalDurationMonths, setTotalDurationMonths] = useState("12");
  const [startMonth, setStartMonth] = useState(() => new Date().toISOString().substring(0, 7));
  const [drawMechanism, setDrawMechanism] = useState<CommitteeDrawMechanism>("lucky_draw");
  const [gracePeriodDays, setGracePeriodDays] = useState("5");
  const [lateFeeAmount, setLateFeeAmount] = useState("0");

  useEffect(() => {
    if (committee) {
      setMode(committee.mode || "group");
      setName(committee.name || "");
      setDescription(committee.description || "");
      setMonthlyContribution(String(committee.monthlyContribution || 10000));
      setCurrency(committee.currency || "PKR");
      setTotalDurationMonths(String(committee.totalDurationMonths || 12));
      setStartMonth(committee.startMonth || new Date().toISOString().substring(0, 7));
      setDrawMechanism(committee.drawMechanism || "lucky_draw");
      setGracePeriodDays(String(committee.gracePeriodDays ?? 5));
      setLateFeeAmount(String(committee.lateFeeAmount ?? 0));
    } else {
      setMode("group");
      setName("");
      setDescription("");
      setMonthlyContribution("10000");
      setCurrency("PKR");
      setTotalDurationMonths("12");
      setStartMonth(new Date().toISOString().substring(0, 7));
      setDrawMechanism("lucky_draw");
      setGracePeriodDays("5");
      setLateFeeAmount("0");
    }
  }, [committee, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        mode,
        monthlyContribution: Number(monthlyContribution) || 0,
        currency: currency.trim() || "PKR",
        totalDurationMonths: Number(totalDurationMonths) || 12,
        startMonth,
        drawMechanism: mode === "solo" ? "lucky_draw" : drawMechanism,
        gracePeriodDays: Number(gracePeriodDays) || 0,
        lateFeeAmount: Number(lateFeeAmount) || 0,
        status: committee ? committee.status : "active",
      });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  const durationNum = Number(totalDurationMonths) || 12;
  const contributionNum = Number(monthlyContribution) || 0;
  const totalLumpSum = durationNum * contributionNum;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{committee ? "Edit plan" : "Create plan"}</DialogTitle>
          <DialogDescription>Configure a group committee or a solo savings plan.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Plan type</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setMode("group")} className={cn("rounded-lg border p-4 text-left transition-colors", mode === "group" ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30")}>
                <div className="flex items-center gap-2 font-medium"><Users className="h-4 w-4" />Group committee</div>
                <p className="mt-1 text-xs text-muted-foreground">Members contribute monthly; one receives payout each cycle.</p>
              </button>
              <button type="button" onClick={() => setMode("solo")} className={cn("rounded-lg border p-4 text-left transition-colors", mode === "solo" ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30")}>
                <div className="flex items-center gap-2 font-medium"><User className="h-4 w-4" />Solo savings</div>
                <p className="mt-1 text-xs text-muted-foreground">Save a fixed amount monthly toward a lump-sum target.</p>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" placeholder={mode === "solo" ? "Dream car savings" : "Family monthly committee"} value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" placeholder="Purpose, rules, or notes" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="monthlyContribution">Monthly amount</Label>
              <Input id="monthlyContribution" type="number" min="1" value={monthlyContribution} onChange={(e) => setMonthlyContribution(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="totalDurationMonths">Duration (months)</Label>
              <Input id="totalDurationMonths" type="number" min="1" max="60" value={totalDurationMonths} onChange={(e) => setTotalDurationMonths(e.target.value)} required />
            </div>
          </div>

          <div className="rounded-lg border border-border/60 bg-muted/20 p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Calculated total lump sum</span>
              <span className="text-lg font-semibold tabular-nums">{currency} {totalLumpSum.toLocaleString()}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{durationNum} installments of {currency} {contributionNum.toLocaleString()}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="startMonth">Start month</Label>
              <DateInput id="startMonth" type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} required />
            </div>
            {mode === "group" && (
              <div className="space-y-2">
                <Label>Payout mechanism</Label>
                <Select value={drawMechanism} onValueChange={(v) => setDrawMechanism(v as CommitteeDrawMechanism)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lucky_draw">Lucky draw</SelectItem>
                    <SelectItem value="bidding">Bidding</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-border/60 pt-4">
            <p className="text-sm font-medium">Late payment rules</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="gracePeriod">Grace period (days)</Label>
                <Input id="gracePeriod" type="number" min="0" value={gracePeriodDays} onChange={(e) => setGracePeriodDays(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lateFee">Late fee ({currency})</Label>
                <Input id="lateFee" type="number" min="0" value={lateFeeAmount} onChange={(e) => setLateFeeAmount(e.target.value)} />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Saving..." : committee ? "Update plan" : "Create plan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}