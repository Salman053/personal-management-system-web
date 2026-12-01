"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { MaintenanceAsset, MaintenanceAssetType } from "@/types";
import { maintenanceService } from "@/services/maintenance";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["Car", "Bike", "Scooter", "Truck", "Home Appliance", "Electronics", "Other"]),
  makeModel: z.string().optional(),
  identifier: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: MaintenanceAsset | null;
  onSaved: () => void;
}

export function AssetDialog({ open, onOpenChange, asset, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: "", type: "Car", makeModel: "", identifier: "", notes: "" },
  });

  useEffect(() => {
    if (asset) {
      reset({ name: asset.name, type: asset.type, makeModel: asset.makeModel || "", identifier: asset.identifier || "", notes: asset.notes || "" });
    } else {
      reset({ name: "", type: "Car", makeModel: "", identifier: "", notes: "" });
    }
  }, [asset, open, reset]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const payload = { ...values, name: values.name.trim(), makeModel: values.makeModel?.trim() || "", identifier: values.identifier?.trim() || "", notes: values.notes?.trim() || "" };
      if (asset) { await maintenanceService.updateAsset(asset.id, payload as any); toast.success("Asset updated"); }
      else { await maintenanceService.createAsset(payload as any); toast.success("Asset added"); }
      onSaved();
      onOpenChange(false);
    } catch (e) { console.error(e); toast.error("Failed to save asset"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{asset ? "Edit asset" : "Add asset"}</DialogTitle>
          <DialogDescription>Track any vehicle or equipment you maintain.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="a-name">Name</Label>
            <Input id="a-name" placeholder="My car, Office AC, Bike..." aria-invalid={!!errors.name} {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={watch("type")} onValueChange={(v) => setValue("type", v as MaintenanceAssetType)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Car", "Bike", "Scooter", "Truck", "Home Appliance", "Electronics", "Other"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="a-model">Make / model</Label>
              <Input id="a-model" placeholder="Honda Civic, Yamaha..." {...register("makeModel")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="a-id">Plate / identifier</Label>
              <Input id="a-id" placeholder="ABC-123, Serial..." {...register("identifier")} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="a-notes">Notes</Label>
            <Textarea id="a-notes" rows={2} placeholder="Optional notes" {...register("notes")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : asset ? "Update asset" : "Add asset"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}