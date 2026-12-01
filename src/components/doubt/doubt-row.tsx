"use client";

import { Clock, CheckCircle2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Doubt } from "@/types/index";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/date-utility";
import { ActionMenu } from "../ui/action-menu";

export default function DoubtRow({
  doubt, onEdit, onDelete, onResolve, onView,
}: {
  doubt: Doubt;
  onEdit: (d: Doubt) => void;
  onDelete: (id: string) => void;
  onResolve: (doubt: Doubt) => void;
  onView: (doubt: Doubt) => void;
}) {
  const statusTone: Record<Doubt["status"], string> = {
    open: "text-chart-4 border-chart-4/30 bg-chart-4/10",
    in_review: "text-chart-2 border-chart-2/30 bg-chart-2/10",
    resolved: "text-chart-3 border-chart-3/30 bg-chart-3/10",
  };
  const priorityTone: Record<Doubt["priority"], string> = {
    Low: "text-muted-foreground",
    Medium: "text-chart-2",
    High: "text-chart-4",
    Critical: "text-destructive",
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-none transition-colors hover:bg-muted/10">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <button type="button" className="text-left text-base font-semibold hover:underline" onClick={() => onView(doubt)}>
            {doubt.title}
          </button>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className={cn("capitalize", statusTone[doubt.status])}>{doubt.status.replace("_", " ")}</Badge>
            <Badge variant="outline" className={cn("capitalize", priorityTone[doubt.priority])}>{doubt.priority}</Badge>
            <Badge variant="secondary" className="capitalize">{doubt.category}</Badge>
          </div>
        </div>
        <ActionMenu item={doubt} onView={onView} onEdit={onEdit} onDelete={onDelete} />
      </div>

      {doubt.details && <p className="line-clamp-2 text-sm text-muted-foreground">{doubt.details}</p>}

      <div className="flex flex-wrap items-center gap-2">
        {doubt.tags?.slice(0, 4).map((t) => (
          <Badge key={t} variant="secondary" className="gap-1 text-[11px]"><Tag className="h-3 w-3" />{t}</Badge>
        ))}
        <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />{formatDate(doubt.createdAt)}
        </div>
      </div>

      {!doubt.isResolved && (
        <div className="border-t border-border/60 pt-3">
          <Button size="sm" variant="outline" onClick={() => onResolve(doubt)}><CheckCircle2 className="h-4 w-4" />Mark resolved</Button>
        </div>
      )}
    </div>
  );
}