"use client";

import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import { useState } from "react";
import { db } from "@/lib/firebase";
import { collection, updateDoc, doc, deleteDoc, addDoc } from "firebase/firestore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useMainContext } from "@/contexts/app-context";
import { Button } from "@/components/ui/button";
import TaskColumn from "./task-column";
import TaskDialog from "./task-dialog";

export type ProjectTask = {
  id: string;
  title: string;
  description: string;
  status: "active" | "completed" | "paused" | "review";
  assignedTo: string;
  dueDate: Date;
  updatedAt: Date;
  projectId: string;
};

const STATUSES: ProjectTask["status"][] = ["active", "review", "paused", "completed"];

export default function TaskBoard({ projectId, userId }: { projectId: string; userId: string }) {
  const { projectTasks }: { projectTasks: ProjectTask[] } = useMainContext();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);

  const handleDragEnd = async (result: any) => {
    const { destination, source, draggableId } = result;
    if (!destination || destination.droppableId === source.droppableId) return;
    await updateDoc(doc(db, "tasks", draggableId), {
      status: destination.droppableId,
      updatedAt: new Date(),
    });
    toast.success(`Task moved to ${destination.droppableId}`);
  };

  const handleDeleteTask = async (id: string) => {
    await deleteDoc(doc(db, "tasks", id));
  };

  const STATUS_THEME: Record<ProjectTask["status"], string> = {
    active: "border-chart-2/20 bg-chart-2/5",
    review: "border-chart-4/20 bg-chart-4/5",
    paused: "border-muted-foreground/20 bg-muted/30",
    completed: "border-chart-3/20 bg-chart-3/5",
  };

  const projectScopedTasks = projectTasks.filter((t) => t.projectId === projectId);

  return (
    <div className="space-y-4 rounded-xl border border-border/70 bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Tasks</h2>
          <p className="text-sm text-muted-foreground">Track work across active, review, paused, and completed.</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>Add task</Button>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible">
          {STATUSES.map((status) => (
            <Droppable droppableId={status} key={status}>
              {(provided) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className={cn("min-h-[320px] min-w-[280px] rounded-lg border p-3 md:min-w-0", STATUS_THEME[status])}
                >
                  <TaskColumn
                    status={status}
                    tasks={projectScopedTasks.filter((t) => t.status === status)}
                    onEdit={(task) => {
                      setEditingTask(task);
                      setIsDialogOpen(true);
                    }}
                    onDelete={handleDeleteTask}
                  />
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      <TaskDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingTask={editingTask}
        onSave={(taskData) => {
          if (taskData.id) {
            updateDoc(doc(db, "tasks", taskData.id), taskData);
          } else {
            addDoc(collection(db, "tasks"), {
              ...taskData,
              projectId,
              userId,
              createdAt: new Date(),
            });
          }
          setEditingTask(null);
        }}
        onCancel={() => setEditingTask(null)}
      />
    </div>
  );
}