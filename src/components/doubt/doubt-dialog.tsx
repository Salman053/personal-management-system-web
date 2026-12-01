"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { Doubt } from "@/types/index";
import { doubtService } from "@/services/doubt";
import { useAuth } from "@/contexts/auth-context";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "@/components/ui/date-input";

const schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  details: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  priority: z.enum(["Low", "Medium", "High", "Critical"] as const),
  status: z.enum(["open", "in_review", "resolved"] as const),
  tags: z.string().optional(),
  reviewBy: z.string().nullable().optional(),
  resolutionExplanation: z.string().optional(),
  sources: z.string().optional(),
});

export type DoubtFormValues = z.infer<typeof schema> & { id?: string; userId: string };

export type DoubtDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingDoubt: (Doubt & { userId: string }) | null;
  onSave: () => void;
  onCancel?: () => void;
};

export default function DoubtDialog({ open, onOpenChange, editingDoubt, onSave, onCancel }: DoubtDialogProps) {
  const { user } = useAuth();
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm<DoubtFormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { title: "", details: "", category: "General", priority: "Low", status: "open", tags: "", reviewBy: null, resolutionExplanation: "", sources: "", userId: user?.uid },
  });

  useEffect(() => {
    if (editingDoubt) {
      reset({
        id: editingDoubt.id,
        userId: editingDoubt.userId,
        title: editingDoubt.title,
        details: editingDoubt.details ?? "",
        category: editingDoubt.category ?? "General",
        priority: editingDoubt.priority,
        status: editingDoubt.status,
        tags: Array.isArray(editingDoubt?.tags) ? editingDoubt.tags.join(", ") : editingDoubt?.tags || "",
        sources: Array.isArray(editingDoubt?.sources) ? editingDoubt.sources.join(", ") : editingDoubt?.sources || "",
        reviewBy: (editingDoubt.reviewBy as any) ?? null,
        resolutionExplanation: editingDoubt?.resolutionExplanation ?? "",
      });
    } else {
      reset({ title: "", details: "", category: "General", priority: "Low", status: "open", tags: "", reviewBy: null, resolutionExplanation: "", sources: "", userId: user?.uid as string });
    }
  }, [editingDoubt, reset, open, user?.uid]);

  const isResolved = watch("status") === "resolved";

  const onSubmit = async (values: DoubtFormValues) => {
    try {
      const payload = {
        ...values,
        userId: user?.uid,
        tags: values.tags ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        sources: values.sources ? values.sources.split(",").map((s) => s.trim()).filter(Boolean) : [],
      } as unknown as Doubt;

      if (editingDoubt) {
        await doubtService.updateDoubt(editingDoubt.id, payload);
        toast.success("Doubt updated");
      } else {
        await doubtService.createDoubt(payload);
        toast.success("Doubt created");
      }
      onSave();
      reset();
      onOpenChange(false);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Failed to save doubt");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingDoubt ? "Edit doubt" : "Create doubt"}</DialogTitle>
          <DialogDescription>{editingDoubt ? "Update details, status, or resolution." : "Capture a question so you can resolve it later."}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title / question</Label>
            <Input id="title" placeholder="What is confusing you?" aria-invalid={!!errors.title} {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="details">Details</Label>
            <Textarea id="details" placeholder="Context, what you tried, errors..." rows={3} {...register("details")} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={watch("category")} onValueChange={(v) => setValue("category", v, { shouldDirty: true })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {["General", "React", "Next.js", "Firebase", "Algorithms", "UI/UX"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={watch("priority")} onValueChange={(v) => setValue("priority", v as any, { shouldDirty: true })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select priority" /></SelectTrigger>
                <SelectContent>
                  {["Low", "Medium", "High", "Critical"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as any, { shouldDirty: true })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_review">In review</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reviewBy">Review by (optional)</Label>
              <DateInput id="reviewBy" name="reviewBy" value={(watch("reviewBy") as string) || ""} onChange={(e: any) => setValue("reviewBy", e.target.value, { shouldDirty: true })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Tags (comma separated)</Label>
            <Input id="tags" placeholder="hooks, rendering, performance" {...register("tags")} />
          </div>

          <div className="space-y-4 rounded-lg border border-border/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <Label htmlFor="resolved-switch">Mark as resolved</Label>
                <p className="text-xs text-muted-foreground">Add explanation and sources when resolved.</p>
              </div>
              <Switch id="resolved-switch" checked={isResolved} onCheckedChange={(checked) => setValue("status", checked ? "resolved" : "open", { shouldDirty: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="resolutionExplanation">Resolution explanation</Label>
              <Textarea id="resolutionExplanation" placeholder="What solved it?" rows={3} {...register("resolutionExplanation")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sources">Sources (comma separated URLs)</Label>
              <Textarea id="sources" rows={2} placeholder="https://docs..." {...register("sources")} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onCancel?.(); onOpenChange(false); }}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{editingDoubt ? "Update doubt" : "Create doubt"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}