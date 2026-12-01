"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { addDays, format } from "date-fns";
import type { MaintenanceAsset, MaintenanceServiceRecord, MaintenanceStatus } from "@/types";
import { maintenanceService } from "@/services/maintenance";
import { reminderServices } from "@/services/reminders";
import { useAuth } from "@/contexts/auth-context";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "@/components/ui/date-input";

const schema = z.object({
  assetId: z.string().min(1, "Asset is required"),
  serviceType: z.string().min(1, "Service type is required"),
  dueDate: z.string().optional(),
  completedDate: z.string().optional(),
  dueMileage: z.string().optional(),
  cost: z.string().optional(),
  intervalDays: z.string().optional(),
  status: z.enum(["upcoming", "due", "overdue", "completed"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record?: MaintenanceServiceRecord | null;
  assets: MaintenanceAsset[];
  onSaved: () => void;
}

const commonServices = ["Oil change", "General service", "Tire change", "Brake service", "Battery check", "Inspection", "Filter replacement", "Cleaning"];

export function ServiceRecordDialog({ open, onOpenChange, record, assets, onSaved }: Props) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { assetId: "", serviceType: "", dueDate: "", completedDate: "", dueMileage: "", cost: "", intervalDays: "", status: "upcoming", notes: "" },
  });

  useEffect(() => {
    if (record) {
      reset({
        assetId: record.assetId,
        serviceType: record.serviceType,
        dueDate: record.dueDate ? format(new Date(record.dueDate), "yyyy-MM-dd") : "",
        completedDate: record.completedDate ? format(new Date(record.completedDate), "yyyy-MM-dd") : "",
        dueMileage: record.dueMileage != null ? String(record.dueMileage) : "",
        cost: record.cost != null ? String(record.cost) : "",
        intervalDays: record.intervalDays != null ? String(record.intervalDays) : "",
        status: record.status,
        notes: record.notes || "",
      });
    } else {
      reset({ assetId: assets[0]?.id || "", serviceType: "", dueDate: "", completedDate: "", dueMileage: "", cost: "", intervalDays: "", status: "upcoming", notes: "" });
    }
  }, [record, open, reset, assets]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const asset = assets.find((a) => a.id === values.assetId);
      const intervalDays = values.intervalDays ? Number(values.intervalDays) : undefined;
      const completedDate = values.completedDate ? new Date(values.completedDate) : undefined;
      const payload = {
        assetId: values.assetId,
        assetName: asset?.name || record?.assetName || "Unknown asset",
        serviceType: values.serviceType.trim(),
        dueDate: values.dueDate ? new Date(values.dueDate) : undefined,
        completedDate,
        dueMileage: values.dueMileage ? Number(values.dueMileage) : undefined,
        cost: values.cost ? Number(values.cost) : undefined,
        intervalDays: intervalDays && intervalDays > 0 ? intervalDays : undefined,
        status: values.status as MaintenanceStatus,
        notes: values.notes?.trim() || "",
      };

      if (record) { await maintenanceService.updateServiceRecord(record.id, payload as any); toast.success("Service record updated"); }
      else { await maintenanceService.createServiceRecord(payload as any); toast.success("Service record added"); }

      const becameCompleted = values.status === "completed" && record?.status !== "completed";
      if (becameCompleted && intervalDays && intervalDays > 0 && user) {
        const baseDate = completedDate || new Date();
        const nextDueDate = addDays(baseDate, intervalDays);
        await maintenanceService.createServiceRecord({
          assetId: payload.assetId,
          assetName: payload.assetName,
          serviceType: payload.serviceType,
          dueDate: nextDueDate,
          intervalDays,
          status: "upcoming",
          notes: `Auto-scheduled from previous ${payload.serviceType.toLowerCase()} service.`,
        } as any);

        try {
          await reminderServices.createReminder({
            channel: ["push"],
            priority: "Medium",
            schedule: { dateTime: nextDueDate, repeat: "none" },
            status: "scheduled",
            title: `${payload.assetName}: ${payload.serviceType} due`,
            type: "Maintenance",
            userId: user.uid,
            description: `Scheduled ${intervalDays} days after the last completed service.`,
          });
        } catch (reminderError) {
          console.error("Failed to create maintenance reminder:", reminderError);
        }
      }

      onSaved();
      onOpenChange(false);
    } catch (e) { console.error(e); toast.error("Failed to save service record"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{record ? "Edit service record" : "Add service record"}</DialogTitle>
          <DialogDescription>Schedule or log maintenance for any asset.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Asset</Label>
            <Select value={watch("assetId")} onValueChange={(v) => setValue("assetId", v, { shouldValidate: true })}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select asset" /></SelectTrigger>
              <SelectContent>{assets.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
            </Select>
            {errors.assetId && <p className="text-sm text-destructive">{errors.assetId.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-type">Service type</Label>
            <Input id="s-type" placeholder="Oil change, general service..." list="service-types" {...register("serviceType")} />
            <datalist id="service-types">{commonServices.map((s) => <option key={s} value={s} />)}</datalist>
            {errors.serviceType && <p className="text-sm text-destructive">{errors.serviceType.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-due">Due date</Label>
              <DateInput id="s-due" name="dueDate" value={watch("dueDate") || ""} onChange={(e: any) => setValue("dueDate", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-done">Completed date</Label>
              <DateInput id="s-done" name="completedDate" value={watch("completedDate") || ""} onChange={(e: any) => setValue("completedDate", e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as MaintenanceStatus)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="due">Due</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-interval">Repeat every (days)</Label>
              <Input id="s-interval" type="number" min="1" placeholder="e.g. 30" {...register("intervalDays")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-km">Due mileage/km</Label>
              <Input id="s-km" type="number" placeholder="Optional" {...register("dueMileage")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-cost">Cost</Label>
              <Input id="s-cost" type="number" placeholder="Optional" {...register("cost")} />
            </div>
          </div>
          {watch("intervalDays") ? <p className="text-xs text-muted-foreground">When marked completed, the next service will be scheduled automatically and a reminder will be created.</p> : null}
          <div className="space-y-2">
            <Label htmlFor="s-notes">Notes</Label>
            <Textarea id="s-notes" rows={2} placeholder="Optional notes" {...register("notes")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : record ? "Update" : "Add service"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}