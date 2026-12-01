import { Edit, Trash2, CalendarDays, User } from "lucide-react";
import { format, isToday, isTomorrow } from "date-fns";
import { Button } from "@/components/ui/button";
import { ProjectTask } from "./task-board";

type Props = {
  task: ProjectTask;
  onEdit: (task: ProjectTask) => void;
  onDelete: (id: string) => void;
};

function toDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value?.toDate === "function") return value.toDate();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function prettyDate(value: any): string {
  const date = toDate(value);
  if (!date) return "No due date";
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "MMM dd, yyyy");
}

export default function TaskCard({ task, onEdit, onDelete }: Props) {
  return (
    <article className="group rounded-lg border border-border/70 bg-card p-3 shadow-none">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium leading-snug">{task.title}</h3>
        <div className="flex shrink-0 gap-0.5">
          <Button size="icon" variant="ghost" className="size-7 text-muted-foreground" onClick={() => onEdit(task)} aria-label={`Edit task ${task.title}`}>
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="size-7 text-muted-foreground hover:text-destructive" onClick={() => onDelete(task.id)} aria-label={`Delete task ${task.title}`}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{task.description || "No description."}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{prettyDate(task.dueDate)}</span>
        {task.assignedTo && <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{task.assignedTo}</span>}
      </div>
    </article>
  );
}