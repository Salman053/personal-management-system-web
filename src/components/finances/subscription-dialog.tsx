"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Subscription } from "@/types";
import { subscriptionsService } from "@/services/subscriptions";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "@/components/ui/date-input";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  currency: z.string().min(1),
  billingCycle: z.enum(["weekly", "monthly", "quarterly", "yearly"]),
  nextRenewalDate: z.string().min(1, "Renewal date is required"),
  category: z.string().min(1),
  paymentMethod: z.string().optional(),
  status: z.enum(["active", "paused", "cancelled"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription?: Subscription | null;
  onSaved: () => void;
}

const categories = ["Streaming", "Software", "Utilities", "Phone/Internet", "Insurance", "Education", "Health", "Other"];

export function SubscriptionDialog({ open, onOpenChange, subscription, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: "", amount: 0, currency: "Rs.", billingCycle: "monthly", nextRenewalDate: "", category: "Other", paymentMethod: "", status: "active", notes: "" },
  });

  useEffect(() => {
    if (subscription) {
      reset({
        name: subscription.name,
        amount: subscription.amount,
        currency: subscription.currency || "Rs.",
        billingCycle: subscription.billingCycle,
        nextRenewalDate: format(new Date(subscription.nextRenewalDate), "yyyy-MM-dd"),
        category: subscription.category || "Other",
        paymentMethod: subscription.paymentMethod || "",
        status: subscription.status,
        notes: subscription.notes || "",
      });
    } else {
      reset({ name: "", amount: 0, currency: "Rs.", billingCycle: "monthly", nextRenewalDate: "", category: "Other", paymentMethod: "", status: "active", notes: "" });
    }
  }, [subscription, open, reset]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const payload = { ...values, name: values.name.trim(), nextRenewalDate: new Date(values.nextRenewalDate), notes: values.notes?.trim() || "", paymentMethod: values.paymentMethod?.trim() || "" };
      if (subscription) { await subscriptionsService.updateSubscription(subscription.id, payload as any); toast.success("Subscription updated"); }
      else { await subscriptionsService.createSubscription(payload as any); toast.success("Subscription added"); }
      onSaved();
      onOpenChange(false);
    } catch (e) { console.error(e); toast.error("Failed to save subscription"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{subscription ? "Edit subscription" : "Add subscription"}</DialogTitle>
          <DialogDescription>Track recurring bills and renewals.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sub-name">Name</Label>
            <Input id="sub-name" placeholder="Netflix, Internet, etc." aria-invalid={!!errors.name} {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sub-amount">Amount</Label>
              <Input id="sub-amount" type="number" step="any" {...register("amount")} />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="sub-currency">Currency</Label>
              <Input id="sub-currency" {...register("currency")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Billing cycle</Label>
              <Select value={watch("billingCycle")} onValueChange={(v) => setValue("billingCycle", v as any)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as any)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sub-renewal">Next renewal</Label>
              <DateInput id="sub-renewal" name="nextRenewalDate" value={watch("nextRenewalDate")} onChange={(e: any) => setValue("nextRenewalDate", e.target.value, { shouldValidate: true })} />
              {errors.nextRenewalDate && <p className="text-sm text-destructive">{errors.nextRenewalDate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={watch("category")} onValueChange={(v) => setValue("category", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sub-method">Payment method</Label>
            <Input id="sub-method" placeholder="Card, bank, cash..." {...register("paymentMethod")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sub-notes">Notes</Label>
            <Textarea id="sub-notes" rows={2} placeholder="Optional notes" {...register("notes")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : subscription ? "Update" : "Add subscription"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}