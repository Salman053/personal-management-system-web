import { Draggable } from "@hello-pangea/dnd";
import { ProjectTask as Task } from "./task-board";
import TaskCard from "./task-card";

type Props = {
  status: string;
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  completed: "Completed",
  paused: "Paused",
  review: "Review",
};

export default function TaskColumn({ status, tasks, onEdit, onDelete }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{STATUS_LABELS[status] || status}</h3>
        <span className="rounded-md bg-background/70 px-2 py-0.5 text-xs text-muted-foreground tabular-nums">{tasks.length}</span>
      </div>
      <div className="space-y-2">
        {tasks.length === 0 && (
          <div className="rounded-lg border border-dashed border-border/70 px-3 py-8 text-center text-xs text-muted-foreground">No tasks</div>
        )}
        {tasks.map((task, index) => (
          <Draggable draggableId={task.id} index={index} key={task.id}>
            {(provided) => (
              <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                <TaskCard task={task} onEdit={onEdit} onDelete={onDelete} />
              </div>
            )}
          </Draggable>
        ))}
      </div>
    </div>
  );
}