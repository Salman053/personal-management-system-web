"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { habitService } from "@/services/habits";
import type { Habit, HabitCategory, HabitType, HabitPriority, HabitDifficulty } from "@/types/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface HabitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit?: Habit | null;
  onSave: () => void;
}

const HABIT_ICONS = ["🏃", "📚", "🧘", "💪", "🥗", "💧", "😴", "🎯", "✍️", "🎨", "🎵", "🌱"];
const HABIT_COLORS = ["#6366f1", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#14b8a6"];

export function HabitDialog({ open, onOpenChange, habit, onSave }: HabitDialogProps) {
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [formData, setFormData] = useState<Partial<Habit>>({
    name: "",
    description: "",
    category: "health",
    type: "build",
    frequency: "daily",
    priority: "medium",
    difficulty: "medium",
    color: HABIT_COLORS[0],
    icon: HABIT_ICONS[0],
    tags: [],
    reminders: [],
    isActive: true,
  });

  useEffect(() => {
    if (habit) {
      setFormData(habit);
      setTags(habit.tags || []);
    } else {
      setFormData({
        name: "",
        description: "",
        category: "health",
        type: "build",
        frequency: "daily",
        priority: "medium",
        difficulty: "medium",
        color: HABIT_COLORS[0],
        icon: HABIT_ICONS[0],
        tags: [],
        reminders: [],
        isActive: true,
      });
      setTags([]);
    }
  }, [habit, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      toast.error("Please enter a habit name");
      return;
    }

    setLoading(true);
    try {
      const habitData = { ...formData, tags, reminders: formData.reminders || [] } as Omit<Habit, "id" | "createdAt" | "updatedAt">;
      if (habit) {
        await habitService.updateHabit(habit.id, habitData as Partial<Habit>);
        toast.success("Habit updated");
      } else {
        await habitService.createHabit(habitData);
        toast.success("Habit created");
      }
      onSave();
    } catch (error) {
      console.error("Error saving habit:", error);
      toast.error("Failed to save habit");
    } finally {
      setLoading(false);
    }
  };

  const addTag = () => {
    const value = newTag.trim();
    if (value && !tags.includes(value)) {
      setTags([...tags, value]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => setTags(tags.filter((tag) => tag !== tagToRemove));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{habit ? "Edit habit" : "Create habit"}</DialogTitle>
          <DialogDescription>
            {habit ? "Update habit details and preferences." : "Define a habit you want to build, quit, or maintain."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Habit name</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Morning walk, reading, no sugar..."
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={formData.category} onValueChange={(value: HabitCategory) => setFormData((prev) => ({ ...prev, category: value }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["health", "fitness", "productivity", "learning", "social", "mindfulness", "creativity", "finance", "environment", "other"].map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Why this habit matters"
              rows={3}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={formData.type} onValueChange={(value: HabitType) => setFormData((prev) => ({ ...prev, type: value }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="build">Build</SelectItem>
                  <SelectItem value="quit">Quit</SelectItem>
                  <SelectItem value="maintain">Maintain</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select value={formData.frequency} onValueChange={(value) => setFormData((prev) => ({ ...prev, frequency: value as any }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={formData.priority} onValueChange={(value: HabitPriority) => setFormData((prev) => ({ ...prev, priority: value }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select value={formData.difficulty} onValueChange={(value: HabitDifficulty) => setFormData((prev) => ({ ...prev, difficulty: value }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy (10 XP)</SelectItem>
                  <SelectItem value="medium">Medium (20 XP)</SelectItem>
                  <SelectItem value="hard">Hard (30 XP)</SelectItem>
                  <SelectItem value="expert">Expert (50 XP)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Icon</Label>
              <div className="flex flex-wrap gap-2">
                {HABIT_ICONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    className={`flex size-9 items-center justify-center rounded-md border text-lg transition-colors ${formData.icon === icon ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}
                    onClick={() => setFormData((prev) => ({ ...prev, icon }))}
                    aria-label={`Select icon ${icon}`}
                    aria-pressed={formData.icon === icon}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {HABIT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`size-9 rounded-md border-2 transition-transform ${formData.color === color ? "scale-105 border-foreground/40" : "border-transparent"}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData((prev) => ({ ...prev, color }))}
                    aria-label={`Select color ${color}`}
                    aria-pressed={formData.color === color}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Add a tag"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <Button type="button" onClick={addTag} variant="outline" size="icon" aria-label="Add tag">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                    {tag}
                    <button type="button" className="rounded-sm p-0.5 hover:bg-muted-foreground/20" onClick={() => removeTag(tag)} aria-label={`Remove tag ${tag}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {habit ? "Update habit" : "Create habit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
