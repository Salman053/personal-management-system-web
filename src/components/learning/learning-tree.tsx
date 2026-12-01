"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, BookOpen, Target, FileText, StickyNote, Check, ExternalLink, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { LearningItem } from "@/types";
import { ActionMenu } from "../ui/action-menu";

interface LearningTreeProps {
  items?: LearningItem[];
  roadmaps?: LearningItem[];
  loading: boolean;
  onEdit: (item: LearningItem) => void;
  onDelete: (itemId: string) => void;
  onCreateChild: (
    type: "roadmap" | "topic" | "subtopic" | "note",
    parent?: LearningItem
  ) => void;
  onToggleCompletion: (itemId: string, completed: boolean) => void;
  onUpdateProgress: (itemId: string, progress: number) => void;
}

export function LearningTree({
  items,
  roadmaps,
  loading = false,
  onEdit,
  onDelete,
  onCreateChild,
  onToggleCompletion,
}: LearningTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-dashed border-border/70 bg-card/40">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });
  };

  const getChildren = (id: string) => items?.filter((item) => item.parentId === id) ?? [];

  const getIcon = (type: string) => {
    const cls = "h-4 w-4 text-muted-foreground";
    switch (type) {
      case "roadmap": return <BookOpen className={cls} />;
      case "topic": return <Target className={cls} />;
      case "subtopic": return <FileText className={cls} />;
      case "note": return <StickyNote className={cls} />;
      default: return <FileText className={cls} />;
    }
  };

  const getNextType = (type: string): "topic" | "subtopic" | "note" => {
    if (type === "roadmap") return "topic";
    if (type === "topic") return "subtopic";
    return "note";
  };

  const renderItem = (item: LearningItem, level = 0) => {
    const children = getChildren(item.id);
    const hasChildren = children.length > 0;
    const open = expanded.has(item.id);
    const nextType = getNextType(item.type);
    const progressValue = item.completed ? 100 : Number(item.progress ?? 0);

    return (
      <div key={item.id} className={cn(level > 0 && "ml-4 border-l border-border/60 pl-4 sm:ml-6 sm:pl-5")}>
        <Card className="mb-3 border-border/70 shadow-none">
          <CardHeader className="p-4 pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                {hasChildren ? (
                  <Button variant="ghost" size="icon" onClick={() => toggle(item.id)} className="mt-0.5 size-7 shrink-0" aria-label={open ? "Collapse" : "Expand"}>
                    {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </Button>
                ) : (
                  <div className="size-7 shrink-0" />
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-md bg-muted">{getIcon(item.type)}</span>
                    <h3 className="text-sm font-semibold sm:text-base">{item.title}</h3>
                    <Badge variant="secondary" className="capitalize text-[11px]">{item.type}</Badge>
                    {item.completed && (
                      <Badge variant="outline" className="gap-1 text-[11px] text-chart-3">
                        <Check className="h-3 w-3" /> Completed
                      </Badge>
                    )}
                  </div>
                  {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
                  {item.type !== "note" && (
                    <div className="flex items-center gap-3">
                      <Progress value={progressValue} className="h-2 flex-1" />
                      <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{progressValue}%</span>
                    </div>
                  )}
                  {item.resources?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {item.resources.map((r, i) => (
                        <Button key={i} size="sm" variant="outline" className="h-7 text-xs" onClick={() => window.open(r.url, "_blank", "noopener,noreferrer")}>
                          <ExternalLink className="h-3 w-3" />
                          {r.label || `Resource ${i + 1}`}
                        </Button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {item.type !== "note" && (
                  <Button size="sm" variant={item.completed ? "secondary" : "outline"} onClick={() => onToggleCompletion(item.id, !item.completed)} className="hidden sm:inline-flex">
                    {item.completed ? "Done" : "Complete"}
                  </Button>
                )}
                {item.type !== "note" && (
                  <Button size="icon" variant="ghost" className="size-8" onClick={() => onCreateChild(nextType, item)} aria-label={`Add ${nextType}`}>
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
                <ActionMenu item={item} onDelete={onDelete} onEdit={onEdit} />
              </div>
            </div>
            {item.type !== "note" && (
              <div className="mt-3 sm:hidden">
                <Button size="sm" variant={item.completed ? "secondary" : "outline"} onClick={() => onToggleCompletion(item.id, !item.completed)} className="w-full">
                  {item.completed ? "Mark incomplete" : "Mark complete"}
                </Button>
              </div>
            )}
          </CardHeader>
          {hasChildren && open && <CardContent className="pt-0 pb-4">{children.map((child) => renderItem(child, level + 1))}</CardContent>}
        </Card>
      </div>
    );
  };

  const roots = roadmaps?.length ? roadmaps : items?.length ? items : [];
  if (!roots.length) return null;
  return <div className="space-y-1">{roots.map((r) => renderItem(r))}</div>;
}