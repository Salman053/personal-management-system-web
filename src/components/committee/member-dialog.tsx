"use client";

import React, { useEffect, useState } from "react";
import { CommitteeMember } from "@/types/committee";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface MemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member?: CommitteeMember | null;
  totalDurationMonths: number;
  onSave: (data: Partial<CommitteeMember>) => Promise<void>;
}

export function MemberDialog({ open, onOpenChange, member, totalDurationMonths, onSave }: MemberDialogProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [payoutMonthAssigned, setPayoutMonthAssigned] = useState<string>("");

  useEffect(() => {
    if (member) {
      setName(member.name || "");
      setEmail(member.email || "");
      setPhone(member.phone || "");
      setPayoutMonthAssigned(member.payoutMonthAssigned ? String(member.payoutMonthAssigned) : "");
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setPayoutMonthAssigned("");
    }
  }, [member, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await onSave({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        payoutMonthAssigned: payoutMonthAssigned ? Number(payoutMonthAssigned) : undefined,
      });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{member ? "Edit member" : "Add member"}</DialogTitle>
          <DialogDescription>Add participant details for payment tracking and reminders.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="memberName">Name</Label>
            <Input id="memberName" placeholder="Member name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="memberEmail">Email (for reminders)</Label>
            <Input id="memberEmail" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="memberPhone">Phone / WhatsApp</Label>
            <Input id="memberPhone" placeholder="+92 300 1234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Assigned payout month (optional)</Label>
            <Select value={payoutMonthAssigned || "none"} onValueChange={(v) => setPayoutMonthAssigned(v === "none" ? "" : v)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not assigned</SelectItem>
                {Array.from({ length: totalDurationMonths }).map((_, idx) => (
                  <SelectItem key={idx + 1} value={String(idx + 1)}>Month {idx + 1}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Saving..." : member ? "Update member" : "Add member"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}