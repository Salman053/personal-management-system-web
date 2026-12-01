"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import type { RecurringTransaction } from "@/types";
import { categoryOptions, TransactionType, PaymentMedium } from "@/types";
import { recurringTransactionsService } from "@/services/recurring-transactions";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "@/components/ui/date-input";
import { Switch } from "@/components/ui/switch";

const schema = z.object({
  type: z.enum(["Income", "Expense", "Borrowed", "Lent"]),
  category: z.string().min(1),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  currency: z.string().min(1),
  medium: z.string().min(1),
  description: z.string().optional(),
  counterparty: z.string().optional(),
  frequency: z.enum(["weekly", "monthly", "yearly"]),
  nextDate: z.string().min(1, "Next date is required"),
  active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule?: RecurringTransaction | null;
  onSaved: () => void;
}

export function RecurringTransactionDialog({ open, onOpenChange, rule, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { type: "Expense", category: "Other Expense", amount: 0, currency: "Rs.", medium: "Cash", description: "", counterparty: "", frequency: "monthly", nextDate: "", active: true },
  });

  useEffect(() => {
    if (rule) {
      reset({
        type: rule.type, category: rule.category, amount: rule.amount, currency: rule.currency || "Rs.", medium: rule.medium || "Cash",
        description: rule.description || "", counterparty: rule.counterparty || "", frequency: rule.frequency, nextDate: format(new Date(rule.nextDate), "yyyy-MM-dd"), active: rule.active,
      });
    } else {
      reset({ type: "Expense", category: "Other Expense", amount: 0, currency: "Rs.", medium: "Cash", description: "", counterparty: "", frequency: "monthly", nextDate: "", active: true });
    }
  }, [rule, open, reset]);

  const type = watch("type") as TransactionType;
  const cats = categoryOptions[type] || [];

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const payload = { ...values, nextDate: new Date(values.nextDate), description: values.description?.trim() || "", counterparty: values.counterparty?.trim() || "" };
      if (rule) { await recurringTransactionsService.updateRule(rule.id, payload as any); toast.success("Recurring rule updated"); }
      else { await recurringTransactionsService.createRule(payload as any); toast.success("Recurring rule added"); }
      onSaved();
      onOpenChange(false);
    } catch (e) { console.error(e); toast.error("Failed to save recurring rule"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{rule ? "Edit recurring rule" : "Add recurring rule"}</DialogTitle>
          <DialogDescription>Automatically track repeating income or expenses.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={watch("type")} onValueChange={(v) => { setValue("type", v as any); setValue("category", (categoryOptions[v as TransactionType] || [])[0] || ""); }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.values(TransactionType).map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={watch("category")} onValueChange={(v) => setValue("category", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="r-amount">Amount</Label>
              <Input id="r-amount" type="number" step="any" {...register("amount")} />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Medium</Label>
              <Select value={watch("medium")} onValueChange={(v) => setValue("medium", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.values(PaymentMedium).map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select value={watch("frequency")} onValueChange={(v) => setValue("frequency", v as any)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-next">Next date</Label>
              <DateInput id="r-next" name="nextDate" value={watch("nextDate")} onChange={(e: any) => setValue("nextDate", e.target.value, { shouldValidate: true })} />
              {errors.nextDate && <p className="text-sm text-destructive">{errors.nextDate.message}</p>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="r-desc">Description</Label>
              <Input id="r-desc" placeholder="Optional" {...register("description")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-cp">Counterparty</Label>
              <Input id="r-cp" placeholder="Optional" {...register("counterparty")} />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
            <div><Label htmlFor="r-active">Active</Label><p className="text-xs text-muted-foreground">Inactive rules won’t be generated.</p></div>
            <Switch id="r-active" checked={watch("active")} onCheckedChange={(v) => setValue("active", v)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : rule ? "Update rule" : "Add rule"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}