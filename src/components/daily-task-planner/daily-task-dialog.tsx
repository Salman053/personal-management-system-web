"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";
import { TaskService } from "@/services/daily-task-planner";
import type { Task } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "../ui/date-input";

export const taskSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  type: z.enum(["Personal", "Work", "Grocery"]),
  dueDate: z.any().optional(),
  for: z.string().min(1, "Assigned person is required"),
  status: z.enum(["pending", "in-progress", "completed"]),
  createdAt: z.any().optional(),
  updatedAt: z.any().optional(),
  completedAt: z.any().optional(),
});

export type TaskFormValues = z.infer<typeof taskSchema>;

type TaskDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTask: TaskFormValues | null;
  onSave: () => void;
  onCancel?: () => void;
  status?: "in-progress" | "completed" | "pending";
};

function toDateTimeLocalString(v: any) {
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 16);
  } catch {
    return "";
  }
}

export function TaskDialog({ open, status, onOpenChange, editingTask, onSave, onCancel }: TaskDialogProps) {
  const { user } = useAuth();
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema) as any,
    defaultValues: {
      title: "",
      description: "",
      type: "Personal",
      for: "self",
      status: status || "pending",
    },
  });

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = form;

  useEffect(() => {
    if (editingTask) {
      reset({
        ...editingTask,
        dueDate: editingTask.dueDate ? toDateTimeLocalString(editingTask.dueDate) : undefined,
        createdAt: editingTask.createdAt ? toDateTimeLocalString(editingTask.createdAt) : undefined,
        updatedAt: editingTask.updatedAt ? toDateTimeLocalString(editingTask.updatedAt) : undefined,
        completedAt: editingTask.completedAt ? toDateTimeLocalString(editingTask.completedAt) : undefined,
      });
    } else {
      reset({
        title: "",
        description: "",
        type: "Personal",
        for: "self",
        status: status || "pending",
        dueDate: "",
      });
    }
  }, [editingTask, reset, open, status]);

  const handleSave = handleSubmit(async (data) => {
    const normalized = {
      ...data,
      dueDate: data.dueDate ? new Date(data.dueDate) : "",
      createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
      updatedAt: new Date(),
      userId: user?.uid as string,
      completedAt: data.completedAt ? new Date(data.completedAt) : "",
    };

    try {
      if (editingTask?.id) {
        await TaskService.updateTask(editingTask.id, normalized as unknown as Task);
        toast.success("Task updated");
      } else {
        await TaskService.createTask(normalized as any);
        toast.success("Task created");
      }
      onSave();
      reset();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message || "Failed to save task");
    }
  });

  const handleCancel = () => {
    onCancel?.();
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>{editingTask ? "Edit task" : "Create task"}</DialogTitle>
          <DialogDescription>
            {editingTask ? "Update task details and status." : "Create a task and track its subtasks later."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSave}>
          <div className="space-y-2">
            <Label htmlFor="task-title">Title</Label>
            <Input id="task-title" placeholder="What needs to be done?" {...register("title")} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message as any}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea id="task-description" rows={3} placeholder="Optional details" {...register("description")} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={watch("type")} onValueChange={(v) => setValue("type", v as any)}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Personal">Personal</SelectItem>
                  <SelectItem value="Work">Work</SelectItem>
                  <SelectItem value="Grocery">Grocery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-for">For</Label>
              <Input id="task-for" placeholder="Self, family, team..." {...register("for")} />
              {errors.for && <p className="text-xs text-destructive">{errors.for.message as any}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as any)}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in-progress">In progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-due">Due date</Label>
              <DateInput id="task-due" value={watch("dueDate") as string | undefined} onChange={(e) => setValue("dueDate", e.target.value)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" type="button" onClick={handleCancel}>Cancel</Button>
            <Button disabled={isSubmitting} type="submit">
              {editingTask ? "Update task" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
