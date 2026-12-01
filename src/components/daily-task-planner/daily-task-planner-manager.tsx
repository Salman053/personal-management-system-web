"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, CheckCircle2, Circle, Clock, Search, ListTodo } from "lucide-react";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { TaskService } from "@/services/daily-task-planner";
import type { Task } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActionMenu } from "../ui/action-menu";
import ConfirmDialog from "../system/confirm-dialog";
import { TaskDialog, type TaskFormValues } from "./daily-task-dialog";

type TaskStatus = "pending" | "in-progress" | "completed";

function TaskCard({
  task,
  onEdit,
  onDelete,
}: {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}) {
  const router = useRouter();
  const isCompleted = task.status === "completed";
  return (
    <Card className="border-border/70 shadow-none transition-colors hover:bg-muted/20">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <button
          type="button"
          onClick={() => router.push(`/dashboard/daily-tasks/${task.id}`)}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            {isCompleted ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-chart-3" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className="truncate">{task.title}</span>
          </CardTitle>
        </button>
        <ActionMenu
          onView={() => router.push(`/dashboard/daily-tasks/${task.id}`)}
          item={task}
          onDelete={onDelete}
          onEdit={onEdit}
        />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="capitalize">{task.type}</Badge>
          <Badge variant="secondary" className="capitalize">{task.for || "self"}</Badge>
          <Badge variant={isCompleted ? "default" : "outline"} className="capitalize">
            {task.status === "in-progress" ? "In progress" : task.status}
          </Badge>
        </div>
        {task.description && <p className="line-clamp-2 text-sm text-muted-foreground">{task.description}</p>}
      </CardContent>
    </Card>
  );
}

export default function DailyTaskPlannerManager() {
  const { dailyTasks } = useMainContext();
  const [activeTab, setActiveTab] = useState<TaskStatus>("in-progress");
  const [search, setSearch] = useState("");
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskFormValues | null>(null);
  const [deletingTask, setDeletingTask] = useState("");
  const [deletingDialogOpen, setDeletingDialogOpen] = useState(false);

  const uniqueTasks = useMemo(() => {
    const seen = new Set<string>();
    return (dailyTasks || []).filter((task: Task) => {
      if (!task?.id || seen.has(task.id)) return false;
      seen.add(task.id);
      return true;
    });
  }, [dailyTasks]);

  const counts = useMemo(() => ({
    pending: uniqueTasks.filter((t: Task) => t.status === "pending").length,
    inProgress: uniqueTasks.filter((t: Task) => t.status === "in-progress").length,
    completed: uniqueTasks.filter((t: Task) => t.status === "completed").length,
  }), [uniqueTasks]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return uniqueTasks.filter((t: Task) => {
      const matchesTab = t.status === activeTab;
      const matchesSearch = !q || t.title?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q) || t.for?.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [uniqueTasks, activeTab, search]);

  function openTaskEditor(t?: TaskFormValues) {
    setEditingTask(t || null);
    setTaskDialogOpen(true);
  }

  async function handleDelete() {
    try {
      await TaskService.deleteTask(deletingTask);
      toast.success("Task deleted");
      setDeletingDialogOpen(false);
      setDeletingTask("");
    } catch (e: any) {
      toast.error(e?.message || "Failed to delete task");
    }
  }

  const emptyLabel: Record<TaskStatus, string> = {
    pending: "No pending tasks",
    "in-progress": "No active tasks",
    completed: "No completed tasks",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Planner"
        description="Plan daily work, track progress, and keep subtasks organized."
        icon={<ListTodo className="h-5 w-5" />}
        actions={
          <Button onClick={() => openTaskEditor()}>
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <StatCard label="In progress" value={counts.inProgress} icon={<Clock className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Pending" value={counts.pending} icon={<Circle className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Completed" value={counts.completed} icon={<CheckCircle2 className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TaskStatus)} className="w-full sm:w-auto">
          <TabsList>
            <TabsTrigger value="in-progress">Active ({counts.inProgress})</TabsTrigger>
            <TabsTrigger value="pending">Pending ({counts.pending})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({counts.completed})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." className="pl-9" aria-label="Search tasks" />
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {filtered.map((t: Task) => (
            <TaskCard
              key={t.id}
              task={t}
              onDelete={(taskId) => {
                setDeletingTask(taskId);
                setDeletingDialogOpen(true);
              }}
              onEdit={(task) => {
                setEditingTask(task as any);
                setTaskDialogOpen(true);
              }}
            />
          ))}
        </div>
      ) : (
        <Card className="border-border/70 border-dashed shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <ListTodo className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-foreground">{search ? "No matching tasks" : emptyLabel[activeTab]}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search ? "Try a different search term." : "Create a task to get started."}
              </p>
            </div>
            {!search && (
              <Button variant="outline" onClick={() => openTaskEditor()}>
                <Plus className="h-4 w-4" />
                Add task
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <TaskDialog
        status={activeTab}
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        editingTask={editingTask}
        onSave={() => setTaskDialogOpen(false)}
        onCancel={() => setEditingTask(null)}
      />
      <ConfirmDialog
        open={deletingDialogOpen}
        destructive
        onCancel={() => {
          setDeletingDialogOpen(false);
          setDeletingTask("");
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
