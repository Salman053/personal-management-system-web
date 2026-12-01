"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "../ui/date-input";

export type TaskFormData = {
  id?: string;
  title: string;
  description: string;
  status: "active" | "completed" | "paused" | "review";
  assignedTo: string;
  dueDate: Date | any;
};

type TaskDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTask: TaskFormData | null;
  onSave: (task: TaskFormData) => void;
  onCancel?: () => void;
};

const emptyForm = (): TaskFormData => ({ title: "", description: "", status: "active", assignedTo: "self", dueDate: "" });

export default function TaskDialog({ open, onOpenChange, editingTask, onSave, onCancel }: TaskDialogProps) {
  const [formData, setFormData] = useState<TaskFormData>(emptyForm());

  useEffect(() => {
    setFormData(editingTask ? { ...editingTask } : emptyForm());
  }, [editingTask, open]);

  const handleChange = (field: keyof TaskFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    if (!formData.title.trim()) { toast.warning("Please enter a task title"); return; }
    if (!formData.dueDate) { toast.warning("Please select a due date"); return; }
    onSave({ ...formData, title: formData.title.trim(), description: formData.description.trim(), updatedAt: new Date() } as TaskFormData);
    setFormData(emptyForm());
    onOpenChange(false);
  };

  const handleCancel = () => { onCancel?.(); onOpenChange(false); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editingTask ? "Edit task" : "Create task"}</DialogTitle>
          <DialogDescription>{editingTask ? "Update task details." : "Add a task to this project."}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="Task title" value={formData.title} onChange={(e) => handleChange("title", e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" placeholder="What needs to be done?" rows={3} value={formData.description} onChange={(e) => handleChange("description", e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={formData.status} onValueChange={(value: "active" | "completed" | "paused" | "review") => handleChange("status", value)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="assignedTo">Assigned to</Label>
              <Input id="assignedTo" placeholder="Self, teammate..." value={formData.assignedTo} onChange={(e) => handleChange("assignedTo", e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dueDate">Due date</Label>
            <DateInput value={formData.dueDate} id="dueDate" name="dueDate" onChange={(e) => handleChange("dueDate", e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>Cancel</Button>
          <Button onClick={handleSave}>{editingTask ? "Update task" : "Create task"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}