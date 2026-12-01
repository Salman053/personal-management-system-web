"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/contexts/auth-context";
import { learningService } from "@/services/learning";
import { LearningItem } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "../ui/date-input";

interface LearningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: LearningItem | null;
  parent?: LearningItem | null;
  onSave: () => void;
}

const learningItemSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters").max(100, "Title must be less than 100 characters"),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  type: z.enum(["roadmap", "topic", "subtopic", "note"]),
  parentId: z.string().optional(),
  progress: z.number().min(0).max(100).default(0),
  completed: z.boolean().default(false),
  estimatedTime: z.number().min(0, "Estimated time cannot be negative").optional(),
  actualTime: z.number().min(0, "Actual time cannot be negative").optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: z.union([z.date(), z.string().datetime().or(z.literal(""))]).optional(),
  hasAssessment: z.boolean().default(false),
  score: z.number().min(0).max(100).optional(),
  tags: z.array(z.string().min(1)).optional(),
  resources: z.array(z.object({ label: z.string().min(1, "Resource label required"), url: z.string().url("Invalid URL") })).optional(),
});

type FormData = Omit<LearningItem, "id" | "createdBy" | "createdAt" | "updatedAt">;

function getChildType(parentType: string): "topic" | "subtopic" | "note" {
  switch (parentType) {
    case "roadmap": return "topic";
    case "topic": return "subtopic";
    default: return "note";
  }
}

export function LearningDialog({ open, onOpenChange, item, parent, onSave }: LearningDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const makeDefault = (): FormData => {
    const defaultType = parent ? getChildType(parent.type) : "roadmap";
    return {
      title: "",
      description: "",
      type: defaultType,
      parentId: parent?.id || "",
      progress: 0,
      completed: false,
      resources: [],
      tags: [],
      estimatedTime: 0,
      actualTime: 0,
      userId: user?.uid as string,
      priority: "medium",
      dueDate: "",
      hasAssessment: false,
      score: 0,
    };
  };

  const [formData, setFormData] = useState<FormData>(makeDefault());

  useEffect(() => {
    if (item) {
      setFormData({
        title: item.title,
        description: item.description,
        type: item.type,
        parentId: item.parentId,
        userId: user?.uid as string,
        progress: item.progress,
        completed: item.completed,
        resources: item.resources || [],
        tags: item.tags || [],
        estimatedTime: item.estimatedTime || 0,
        actualTime: item.actualTime || 0,
        priority: item.priority || "medium",
        dueDate: (item.dueDate as any) || "",
        hasAssessment: item.hasAssessment || false,
        score: item.score || 0,
      });
    } else {
      setFormData(makeDefault());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, parent, open, user?.uid]);

  const handleChange = (field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      const cleanedResources = formData.resources.filter((r) => r.label.trim() && r.url.trim());
      const cleanedTags = formData.tags.filter((t) => t.trim());
      const learningData = {
        ...formData,
        title: formData.title.trim(),
        description: (formData.description || "").trim(),
        parentId: parent?.id || formData.parentId || "",
        resources: cleanedResources,
        tags: cleanedTags,
        dueDate: formData.dueDate ? new Date(formData.dueDate as any) : "",
      };

      const parsed = learningItemSchema.safeParse(learningData);
      if (!parsed.success) {
        parsed.error.issues.forEach((err) => toast.error(err.message));
        return;
      }

      if (item?.id) {
        await learningService.updateLearningItem(item.id, { ...parsed.data, updatedAt: new Date() } as any);
        toast.success("Learning item updated");
      } else {
        await learningService.createLearningItem(user.uid, { ...parsed.data, priority: parsed.data.priority, userId: user.uid } as any);
        toast.success("Learning item created");
      }
      onSave();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving learning item:", error);
      toast.error(error?.message || "Failed to save learning item");
    } finally {
      setLoading(false);
    }
  };

  const addResource = () => setFormData((prev) => ({ ...prev, resources: [...prev.resources, { label: "", url: "" }] }));
  const updateResource = (index: number, value: { label: string; url: string }) =>
    setFormData((prev) => ({ ...prev, resources: prev.resources.map((r, i) => (i === index ? value : r)) }));
  const removeResource = (index: number) =>
    setFormData((prev) => ({ ...prev, resources: prev.resources.filter((_, i) => i !== index) }));

  const typeLabel = formData.type.charAt(0).toUpperCase() + formData.type.slice(1);
  const isNote = formData.type === "note";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item ? `Edit ${typeLabel.toLowerCase()}` : `Create ${typeLabel.toLowerCase()}`}</DialogTitle>
          <DialogDescription>
            {parent ? `Under ${parent.title}. ` : ""}
            {item ? "Update details and track progress." : "Add a new item to your learning plan."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" required minLength={2} value={formData.title} onChange={(e) => handleChange("title", e.target.value)} placeholder={`${typeLabel} title`} />
            </div>
            {!formData.parentId && (
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={formData.type} onValueChange={(value) => handleChange("type", value)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="roadmap">Roadmap</SelectItem>
                    <SelectItem value="topic">Topic</SelectItem>
                    <SelectItem value="subtopic">Subtopic</SelectItem>
                    <SelectItem value="note">Note</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" value={formData.description || ""} onChange={(e) => handleChange("description", e.target.value)} placeholder="What is this about?" rows={3} />
          </div>

          {!isNote && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input id="tags" value={formData.tags.join(", ")} onChange={(e) => handleChange("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} placeholder="React, algorithms, math" />
                  <p className="text-xs text-muted-foreground">Separate tags with commas.</p>
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={formData.priority} onValueChange={(value) => handleChange("priority", value)}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="estimatedTime">Estimated time (weeks)</Label>
                  <Input id="estimatedTime" type="number" min="0" value={formData.estimatedTime || ""} onChange={(e) => handleChange("estimatedTime", Number(e.target.value) || 0)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="actualTime">Actual time (weeks)</Label>
                  <Input id="actualTime" type="number" min="0" value={formData.actualTime || ""} onChange={(e) => handleChange("actualTime", Number(e.target.value) || 0)} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dueDate">Due date</Label>
                  <DateInput id="dueDate" value={formData.dueDate as any} onChange={(e) => handleChange("dueDate", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Assessment</Label>
                  <div className="flex items-center gap-3 rounded-md border border-border/70 px-3 py-2">
                    <Checkbox id="hasAssessment" checked={formData.hasAssessment} onCheckedChange={(checked) => handleChange("hasAssessment", !!checked)} />
                    <Label htmlFor="hasAssessment" className="font-normal">Has assessment</Label>
                    <Input id="score" type="number" min="0" max="100" disabled={!formData.hasAssessment} value={formData.score || ""} onChange={(e) => handleChange("score", e.target.value === "" ? 0 : Number(e.target.value))} placeholder="Score %" className="ml-auto w-28" />
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Resources</Label>
              <Button type="button" variant="outline" size="sm" onClick={addResource}>
                <Plus className="h-4 w-4" /> Add resource
              </Button>
            </div>
            <div className="space-y-2">
              {formData.resources.map((resource, index) => (
                <div key={index} className="flex gap-2">
                  <Input value={resource.label} onChange={(e) => updateResource(index, { ...resource, label: e.target.value })} placeholder="Label" className="flex-1" />
                  <Input value={resource.url} onChange={(e) => updateResource(index, { ...resource, url: e.target.value })} placeholder="https://..." className="flex-1" />
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeResource(index)} aria-label="Remove resource">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {formData.resources.length === 0 && (
                <p className="rounded-md border border-dashed border-border/70 px-3 py-6 text-center text-sm text-muted-foreground">No resources added.</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {item ? "Save changes" : `Create ${formData.type}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}