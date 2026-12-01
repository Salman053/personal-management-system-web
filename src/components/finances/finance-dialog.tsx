"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";
import { financeServices } from "@/services/transactions";
import { FinanceRecord, TransactionType, PaymentMedium, TransactionStatus, categoryOptions } from "@/types/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DateInput from "../ui/date-input";
import { CustomSelect } from "../shared/custom-select";

interface FinanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record?: FinanceRecord | null;
  onSave: () => void;
  recordType?: TransactionType | string;
}

function createEmptyRecord(type: TransactionType, userId: string): FinanceRecord {
  return {
    type,
    amount: "" as any,
    category: "" as any,
    counterparty: "",
    counterpartyDetails: { address: "", email: "", phone: "" },
    medium: PaymentMedium.Cash,
    description: "",
    date: new Date().toISOString().split("T")[0],
    userId,
    status: TransactionStatus.Pending,
  };
}

export default function FinanceRecordDialog({ open, onOpenChange, record, recordType, onSave }: FinanceDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const initialType = (recordType as TransactionType) || TransactionType.Income;
  const [formData, setFormData] = useState<FinanceRecord>(createEmptyRecord(initialType, ""));

  useEffect(() => {
    if (record) {
      setFormData({
        ...record,
        counterpartyDetails: {
          address: record.counterpartyDetails?.address || "",
          email: record.counterpartyDetails?.email || "",
          phone: record.counterpartyDetails?.phone || "",
        },
      });
    } else {
      setFormData(createEmptyRecord((recordType as TransactionType) || TransactionType.Expense, user?.uid || ""));
    }
  }, [record, open, user, recordType]);

  const handleChange = (field: keyof FinanceRecord, value: any) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "type") {
        const validCategories = categoryOptions[value as TransactionType] || [];
        if (!validCategories.includes(next.category as string)) {
          next.category = "" as any;
        }
      }
      return next;
    });
  };

  const handleNestedChange = (parentField: "counterpartyDetails", childField: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [parentField]: {
        ...(prev[parentField] || {}),
        [childField]: value,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Session expired. Please sign in again.");
      return;
    }
    if (!formData.category) {
      toast.error("Please select a category");
      return;
    }
    if (Number(formData.amount) <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }

    if (formData.type === TransactionType.Lent || formData.type === TransactionType.Borrowed) {
      if (!formData.counterpartyDetails?.phone || formData.counterpartyDetails.phone.length < 10 || !formData.counterpartyDetails?.email) {
        toast.error("Counterparty phone and email are required for lent/borrowed records");
        return;
      }
    }

    setLoading(true);
    try {
      const payload = { ...formData, amount: Number(formData.amount), userId: user.uid };
      if (record?.id) {
        await financeServices.updateFinanceRecord(record.id, payload);
        toast.success("Record updated");
      } else {
        await financeServices.createFinanceRecord(payload);
        toast.success("Record added");
      }
      onSave();
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving finance record:", error);
      toast.error("Failed to save record");
    } finally {
      setLoading(false);
    }
  };

  const isLending = formData.type === TransactionType.Borrowed || formData.type === TransactionType.Lent;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{record ? "Edit transaction" : "Add transaction"}</DialogTitle>
          <DialogDescription>
            {record ? "Update this financial record." : "Record income, expense, borrowed, or lent money."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <CustomSelect
                options={Object.values(TransactionType) as any}
                value={formData.type}
                onChange={(value) => handleChange("type", value as TransactionType)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (Rs)</Label>
              <Input
                id="amount"
                type="number"
                value={formData.amount}
                onChange={(e) => handleChange("amount", e.target.value)}
                min={0}
                step="1"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <CustomSelect
                required
                options={categoryOptions[formData.type] || []}
                value={formData.category}
                onChange={(value) => handleChange("category", value)}
                placeholder="Select category"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="medium">Payment medium</Label>
              <CustomSelect
                options={Object.values(PaymentMedium) as any}
                value={formData.medium}
                onChange={(value) => handleChange("medium", value as PaymentMedium)}
              />
            </div>
          </div>

          {isLending && (
            <div className="grid gap-4 rounded-lg border border-border/70 bg-muted/20 p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="counterparty">Counterparty name</Label>
                <Input
                  id="counterparty"
                  value={formData.counterparty || ""}
                  onChange={(e) => handleChange("counterparty", e.target.value)}
                  placeholder="Person or company"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.counterpartyDetails?.email || ""}
                  onChange={(e) => handleNestedChange("counterpartyDetails", "email", e.target.value)}
                  placeholder="name@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.counterpartyDetails?.phone || ""}
                  onChange={(e) => handleNestedChange("counterpartyDetails", "phone", e.target.value)}
                  placeholder="03XXXXXXXXX"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <Input
                  id="address"
                  value={formData.counterpartyDetails?.address || ""}
                  onChange={(e) => handleNestedChange("counterpartyDetails", "address", e.target.value)}
                  placeholder="Address"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dueDate">Due date</Label>
                <DateInput
                  id="dueDate"
                  value={formData.dueDate ? new Date(formData.dueDate).toISOString().split("T")[0] : ""}
                  onChange={(e) => handleChange("dueDate", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <CustomSelect
                  options={Object.values(TransactionStatus) as any}
                  value={formData.status || TransactionStatus.Pending}
                  onChange={(value) => handleChange("status", value as TransactionStatus)}
                />
              </div>
            </div>
          )}

          {!isLending && (
            <div className="space-y-2">
              <Label htmlFor="date">Transaction date</Label>
              <DateInput
                id="date"
                value={formData.date ? new Date(formData.date).toISOString().split("T")[0] : ""}
                onChange={(e) => handleChange("date", e.target.value)}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="Add context for this transaction"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {record ? "Update transaction" : "Add transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
