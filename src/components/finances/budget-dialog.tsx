"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { Budget } from "@/types";
import { ExpenseCategory } from "@/types";
import { budgetsService } from "@/services/budgets";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z.object({
  category: z.string().min(1, "Category is required"),
  month: z.coerce.number().min(1).max(12),
  year: z.coerce.number().min(2000).max(2100),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  currency: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget?: Budget | null;
  onSaved: () => void;
}

export function BudgetDialog({ open, onOpenChange, budget, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { category: ExpenseCategory.Food, month: new Date().getMonth() + 1, year: new Date().getFullYear(), amount: 0, currency: "Rs." },
  });

  useEffect(() => {
    const current = new Date();
    if (budget) reset({ category: budget.category, month: budget.month, year: budget.year, amount: budget.amount, currency: budget.currency || "Rs." });
    else reset({ category: ExpenseCategory.Food, month: current.getMonth() + 1, year: current.getFullYear(), amount: 0, currency: "Rs." });
  }, [budget, open, reset]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      if (budget) { await budgetsService.updateBudget(budget.id, values as any); toast.success("Budget updated"); }
      else { await budgetsService.createBudget(values as any); toast.success("Budget added"); }
      onSaved();
      onOpenChange(false);
    } catch (e) { console.error(e); toast.error("Failed to save budget"); }
    finally { setSaving(false); }
  };

  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{budget ? "Edit budget" : "Add budget"}</DialogTitle>
          <DialogDescription>Set a monthly spending limit for a category.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={watch("category")} onValueChange={(v) => setValue("category", v)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.values(ExpenseCategory).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Month</Label>
              <Select value={String(watch("month"))} onValueChange={(v) => setValue("month", Number(v))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{months.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="b-year">Year</Label>
              <Input id="b-year" type="number" {...register("year")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="b-amount">Amount</Label>
              <Input id="b-amount" type="number" step="any" {...register("amount")} />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="b-currency">Currency</Label>
              <Input id="b-currency" {...register("currency")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : budget ? "Update budget" : "Add budget"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}