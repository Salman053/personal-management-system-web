"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Settings, Calendar, Search, Filter, MessageCircle, Mail, Share2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { TaskService } from "@/services/daily-task-planner";
import { NotificationService } from "@/services/notification-service";
import { formatDate } from "@/lib/date-utility";
import { type SubTask, type Task, type NotificationContact, predefinedContacts } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ActionMenu } from "@/components/ui/action-menu";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { EnhancedSubTaskDialog } from "./enhanced-sub-task-dialog";
import { NotificationContactsDialog } from "./notification-contacts-dialog";

export default function EnhancedSingleTask() {
  const { taskId } = useParams();
  const router = useRouter();
  const { dailyTaskSubTask, dailyTasks } = useMainContext();
  const [selectedFor, setSelectedFor] = useState<string | null>(null);
  const [subTaskDialog, setSubTaskDialog] = useState(false);
  const [contactsDialog, setContactsDialog] = useState(false);
  const [deletingSubTask, setDeletingSubTask] = useState("");
  const [deletingDialogOpen, setDeleteModalOpen] = useState(false);
  const [editingSubtask, setEditingSubtask] = useState<SubTask | null>(null);
  const [notificationContacts, setNotificationContacts] = useState<NotificationContact[]>(predefinedContacts);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "pending">("all");

  const currentTask = dailyTasks.find((t: Task) => t.id === taskId) as Task | undefined;

  const taskSubtasks: SubTask[] = useMemo(
    () => (dailyTaskSubTask || []).filter((s: SubTask) => s.taskId === taskId),
    [dailyTaskSubTask, taskId]
  );

  const uniqueFors = useMemo(() => Array.from(new Set(taskSubtasks.map((s) => s.for).filter(Boolean))), [taskSubtasks]);

  const filteredByFor = useMemo(() => {
    const result = selectedFor ? taskSubtasks.filter((s) => s.for === selectedFor) : taskSubtasks;
    return [...result].sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted));
  }, [taskSubtasks, selectedFor]);

  const filteredSubtasks = useMemo(() => {
    return filteredByFor.filter((subtask) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !q || subtask.title.toLowerCase().includes(q) || subtask.description?.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "completed" && subtask.isCompleted) ||
        (statusFilter === "pending" && !subtask.isCompleted);
      return matchesSearch && matchesStatus;
    });
  }, [filteredByFor, searchQuery, statusFilter]);

  const completedSubtasks = filteredByFor.filter((s) => s.isCompleted);
  const pendingSubtasks = filteredByFor.filter((s) => !s.isCompleted);
  const completionPercentage = filteredByFor.length > 0 ? Math.round((completedSubtasks.length / filteredByFor.length) * 100) : 0;

  useEffect(() => {
    if (currentTask?.id) {
      TaskService.updateTaskStatus(currentTask.id, completionPercentage).catch((e) => toast.error(e.message));
    }
  }, [completionPercentage, currentTask?.id]);

  if (!currentTask) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
          <p className="font-medium">Task not found</p>
          <p className="text-sm text-muted-foreground">The task may have been deleted or the link is invalid.</p>
          <Button variant="outline" onClick={() => router.push("/dashboard/daily-tasks")}>
            <ArrowLeft className="h-4 w-4" />
            Back to tasks
          </Button>
        </CardContent>
      </Card>
    );
  }

  const buildMessage = () => {
    const header = `📌 *Task*: ${currentTask.title}\n${currentTask.description ? `📝 ${currentTask.description}\n` : ""}${selectedFor ? `👤 *For*: ${selectedFor}` : ""}`;
    const subtaskLines = filteredByFor
      .map((s, i) => `${i + 1}. ${s.isCompleted ? "✅" : "❌"} ${s.title}${s.description ? ` - ${s.description}` : ""}${s.for && !selectedFor ? ` (for: ${s.for})` : ""}`)
      .join("\n");
    const footer = `\n\n📊 *Summary*:\n• Total: ${filteredByFor.length}\n• Completed: ${completedSubtasks.length}\n• Pending: ${pendingSubtasks.length}\n• Progress: ${completionPercentage}%`;
    return `${header}\n\n${subtaskLines}${footer}`;
  };

  const sendWhatsApp = async () => {
    const phoneContacts = notificationContacts.filter((c) => c.phone?.trim());
    if (phoneContacts.length === 0) {
      toast.error("No WhatsApp contacts configured");
      return;
    }
    try {
      const message = buildMessage();
      await Promise.all(phoneContacts.map((c) => NotificationService.sendWhatsAppMessage(c.phone!, message)));
      toast.success(`WhatsApp sent to ${phoneContacts.length} contact(s)`);
    } catch (error: any) {
      toast.error(error?.message || "Failed to send WhatsApp");
    }
  };

  const sendEmail = async () => {
    const emailContacts = notificationContacts.filter((c) => c.email?.trim());
    if (emailContacts.length === 0) {
      toast.error("No email contacts configured");
      return;
    }
    const subject = `Task update: ${currentTask.title}${selectedFor ? ` (${selectedFor})` : ""}`;
    const taskItems = filteredByFor.map((t) => `- ${t.title}: ${t.isCompleted ? "Completed" : "Pending"}`);
    try {
      await Promise.all(
        emailContacts.map((contact) =>
          NotificationService.sendEmail(contact.email!, subject, "Daily Task Progress", "Task progress update", taskItems)
        )
      );
      toast.success(`Email sent to ${emailContacts.length} contact(s)`);
    } catch (error: any) {
      toast.error(error?.message || "Failed to send email");
    }
  };

  const shareExternal = async () => {
    const message = buildMessage();
    const title = `${currentTask.title}${selectedFor ? ` (${selectedFor})` : ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ text: message, title });
        toast.success("Shared");
      } else {
        await navigator.clipboard.writeText(message);
        toast.success("Task details copied to clipboard");
      }
    } catch {
      toast.error("Could not share task details");
    }
  };

  const handleDelete = async () => {
    try {
      await TaskService.deleteSubtask(deletingSubTask);
      setDeleteModalOpen(false);
      setDeletingSubTask("");
      toast.success("Subtask deleted");
    } catch (e: any) {
      toast.error(e?.message || "Failed to delete subtask");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border/60 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground" onClick={() => router.push("/dashboard/daily-tasks")}>
            <ArrowLeft className="h-4 w-4" />
            Back to tasks
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{currentTask.title}</h1>
              <Badge variant={completionPercentage === 100 ? "default" : "outline"}>
                {completionPercentage === 100 ? "Completed" : "In progress"}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {currentTask.type} · {currentTask.for || "self"}
              {currentTask.dueDate ? ` · Due ${formatDate(currentTask.dueDate)}` : ""}
            </p>
            {currentTask.description && <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{currentTask.description}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {uniqueFors.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4" />
                  {selectedFor || "All people"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by person</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setSelectedFor(null)}>All</DropdownMenuItem>
                {uniqueFors.map((forValue) => (
                  <DropdownMenuItem key={forValue} onClick={() => setSelectedFor(forValue)}>{forValue}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button variant="outline" size="sm" onClick={() => setContactsDialog(true)}>
            <Settings className="h-4 w-4" />
            Contacts
          </Button>
          <Button size="sm" onClick={() => { setEditingSubtask(null); setSubTaskDialog(true); }}>
            <Plus className="h-4 w-4" />
            Add item
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Progress</CardTitle>
            <CardDescription>Track completion for {selectedFor ? selectedFor : "all subtasks"}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{completionPercentage}% complete</span>
                <span className="font-medium tabular-nums">{completedSubtasks.length}/{filteredByFor.length}</span>
              </div>
              <Progress value={completionPercentage} className="h-2" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{filteredByFor.length}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <p className="text-xs text-muted-foreground">Completed</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-chart-3">{completedSubtasks.length}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <p className="text-xs text-muted-foreground">Pending</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-chart-4">{pendingSubtasks.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Share update</CardTitle>
            <CardDescription>Send progress to configured contacts or share externally.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
              <Button variant="outline" onClick={sendWhatsApp} className="justify-start">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </Button>
              <Button variant="outline" onClick={sendEmail} className="justify-start">
                <Mail className="h-4 w-4" /> Email
              </Button>
              <Button variant="outline" onClick={shareExternal} className="justify-start">
                <Share2 className="h-4 w-4" /> Share/copy
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedFor ? `Sharing ${filteredByFor.length} items for ${selectedFor}.` : `Sharing all ${taskSubtasks.length} items.`}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                {currentTask.type === "Grocery" ? "Shopping list" : "Subtasks"}
              </CardTitle>
              <CardDescription>{filteredSubtasks.length} of {taskSubtasks.length} items shown.</CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search items..." className="pl-9 sm:w-[220px]" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="default">
                    <Filter className="h-4 w-4" />
                    {statusFilter === "all" ? "All status" : statusFilter === "completed" ? "Completed" : "Pending"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setStatusFilter("all")}>All</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("completed")}>Completed</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("pending")}>Pending</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredSubtasks.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[56px] pl-6">Done</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>For</TableHead>
                    {currentTask.type !== "Grocery" && <TableHead className="w-[56px] pr-6"><span className="sr-only">Actions</span></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubtasks.map((subtask) => (
                    <TableRow key={subtask.id} className={subtask.isCompleted ? "bg-muted/20" : ""}>
                      <TableCell className="pl-6">
                        <Checkbox
                          checked={subtask.isCompleted}
                          onCheckedChange={() => TaskService.toggleSubtaskCompletion(subtask.id, subtask.isCompleted)}
                          aria-label={`Mark ${subtask.title} as ${subtask.isCompleted ? "pending" : "completed"}`}
                        />
                      </TableCell>
                      <TableCell className={`font-medium ${subtask.isCompleted ? "text-muted-foreground line-through" : ""}`}>{subtask.title}</TableCell>
                      <TableCell className="max-w-[280px] truncate text-muted-foreground">{subtask.description || "—"}</TableCell>
                      <TableCell>{subtask.for ? <Badge variant="outline">{subtask.for}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
                      {currentTask.type !== "Grocery" && (
                        <TableCell className="pr-6">
                          <ActionMenu
                            item={subtask}
                            onDelete={(subtaskId) => { setDeletingSubTask(subtaskId); setDeleteModalOpen(true); }}
                            onEdit={(item) => { setEditingSubtask(item); setSubTaskDialog(true); }}
                          />
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <p className="font-medium text-foreground">
                {taskSubtasks.length === 0 ? "No items yet" : "No items match your filters"}
              </p>
              <p className="text-sm text-muted-foreground">
                {taskSubtasks.length === 0 ? "Add the first subtask to start tracking progress." : "Try changing search or status filter."}
              </p>
              {taskSubtasks.length === 0 && (
                <Button variant="outline" onClick={() => setSubTaskDialog(true)}>
                  <Plus className="h-4 w-4" /> Add first item
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <EnhancedSubTaskDialog
        open={subTaskDialog}
        onOpenChange={setSubTaskDialog}
        editingSubtask={editingSubtask}
        taskId={taskId as string}
        task={currentTask}
        allSubtasks={taskSubtasks}
        notificationContacts={notificationContacts}
        onSave={() => setEditingSubtask(null)}
        onCancel={() => setEditingSubtask(null)}
      />

      <NotificationContactsDialog
        open={contactsDialog}
        onOpenChange={setContactsDialog}
        contacts={notificationContacts}
        onSave={setNotificationContacts}
      />

      <ConfirmDialog
        open={deletingDialogOpen}
        lockWhilePending
        onCancel={() => { setDeleteModalOpen(false); setDeletingSubTask(""); }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
