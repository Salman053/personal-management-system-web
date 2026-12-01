"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Trash2 } from "lucide-react";
import type { Goal, Milestone } from "@/types";
import { habitService } from "@/services/habits";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "@/components/ui/date-input";

const schema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().optional(),
  targetDate: z.string().min(1, "Target date is required"),
  status: z.enum(["active", "completed", "paused", "cancelled"]),
  progress: z.coerce.number().min(0).max(100),
});

type FormValues = z.infer<typeof schema>;
type MilestoneDraft = { id: string; title: string; targetDate: string; completed: boolean };

interface GoalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: Goal | null;
  onSaved: () => void;
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export function GoalDialog({ open, onOpenChange, goal, onSaved }: GoalDialogProps) {
  const [saving, setSaving] = useState(false);
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([]);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { title: "", description: "", targetDate: "", status: "active", progress: 0 },
  });

  useEffect(() => {
    if (goal) {
      reset({
        title: goal.title,
        description: goal.description || "",
        targetDate: goal.targetDate ? format(new Date(goal.targetDate), "yyyy-MM-dd") : "",
        status: goal.status,
        progress: goal.progress || 0,
      });
      setMilestones((goal.milestones || []).map((m) => ({
        id: m.id || newId(),
        title: m.title || "",
        targetDate: m.targetDate ? format(new Date(m.targetDate), "yyyy-MM-dd") : "",
        completed: !!m.completed,
      })));
    } else {
      reset({ title: "", description: "", targetDate: "", status: "active", progress: 0 });
      setMilestones([]);
    }
  }, [goal, open, reset]);

  const addMilestone = () => {
    setMilestones((prev) => [...prev, { id: newId(), title: "", targetDate: "", completed: false }]);
  };

  const updateMilestone = (id: string, patch: Partial<MilestoneDraft>) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeMilestone = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const cleanMilestones: Milestone[] = milestones
        .filter((m) => m.title.trim())
        .map((m) => {
          const existing = goal?.milestones?.find((em) => em.id === m.id);
          return {
            id: m.id,
            title: m.title.trim(),
            description: existing?.description || "",
            targetDate: m.targetDate ? new Date(m.targetDate) : new Date(values.targetDate),
            completed: m.completed,
            completedAt: m.completed ? (existing?.completedAt || new Date()) : undefined,
            xpReward: existing?.xpReward || 10,
          };
        });

      const autoProgress = cleanMilestones.length > 0
        ? Math.round((cleanMilestones.filter((m) => m.completed).length / cleanMilestones.length) * 100)
        : values.progress;

      const payload = {
        title: values.title.trim(),
        description: values.description?.trim() || "",
        targetDate: new Date(values.targetDate),
        status: values.status,
        progress: values.status === "completed" ? 100 : autoProgress,
        habitIds: goal?.habitIds || [],
        milestones: cleanMilestones,
      };

      if (goal) {
        await habitService.updateGoal(goal.id, payload as any);
        toast.success("Goal updated");
      } else {
        await habitService.createGoal(payload as any);
        toast.success("Goal created");
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to save goal");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{goal ? "Edit goal" : "Create goal"}</DialogTitle>
          <DialogDescription>Set a clear target, milestones, and track your progress.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="goal-title">Title</Label>
            <Input id="goal-title" placeholder="e.g. Save emergency fund" aria-invalid={!!errors.title} {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal-description">Description</Label>
            <Textarea id="goal-description" rows={3} placeholder="What does success look like?" {...register("description")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="goal-target">Target date</Label>
              <DateInput id="goal-target" name="targetDate" value={watch("targetDate")} onChange={(e: any) => setValue("targetDate", e.target.value, { shouldValidate: true })} />
              {errors.targetDate && <p className="text-sm text-destructive">{errors.targetDate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as any)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal-progress">Progress ({watch("progress") || 0}%)</Label>
            <Input id="goal-progress" type="number" min={0} max={100} {...register("progress")} />
            <p className="text-xs text-muted-foreground">If milestones are added, progress is calculated from completed milestones on save.</p>
            {errors.progress && <p className="text-sm text-destructive">{errors.progress.message}</p>}
          </div>

          <div className="space-y-3 rounded-lg border border-border/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Milestones</p>
                <p className="text-xs text-muted-foreground">Break the goal into smaller checkpoints.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addMilestone}><Plus className="h-4 w-4" />Add</Button>
            </div>
            {milestones.length === 0 ? (
              <p className="text-sm text-muted-foreground">No milestones yet.</p>
            ) : (
              <div className="space-y-3">
                {milestones.map((m) => (
                  <div key={m.id} className="grid gap-2 rounded-md border border-border/60 p-3 sm:grid-cols-[auto_1fr_160px_auto] sm:items-center">
                    <Checkbox checked={m.completed} onCheckedChange={(v) => updateMilestone(m.id, { completed: !!v })} aria-label="Milestone completed" />
                    <Input value={m.title} onChange={(e) => updateMilestone(m.id, { title: e.target.value })} placeholder="Milestone title" />
                    <DateInput id={`ms-${m.id}`} name={`ms-${m.id}`} value={m.targetDate} onChange={(e: any) => updateMilestone(m.id, { targetDate: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => removeMilestone(m.id)} aria-label="Remove milestone"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : goal ? "Update goal" : "Create goal"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}