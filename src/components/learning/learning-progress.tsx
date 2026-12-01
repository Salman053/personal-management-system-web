"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Target, FileText, StickyNote, TrendingUp } from "lucide-react";
import { LearningItem } from "@/types";

interface LearningProgressProps {
  items: LearningItem[];
}

export function LearningProgress({ items }: LearningProgressProps) {
  const roadmaps = items.filter((item) => item.type === "roadmap");

  const getTypeIcon = (type: string) => {
    const cls = "h-4 w-4 text-muted-foreground";
    switch (type) {
      case "roadmap": return <BookOpen className={cls} />;
      case "topic": return <Target className={cls} />;
      case "subtopic": return <FileText className={cls} />;
      case "note": return <StickyNote className={cls} />;
      default: return <FileText className={cls} />;
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress === 100) return "text-chart-3";
    if (progress >= 50) return "text-chart-2";
    return "text-muted-foreground";
  };

  const getChildItems = (parentId: string) => items.filter((item) => item.parentId === parentId);

  const overallProgress = items.length === 0 ? 0 : Math.round(items.reduce((sum, item) => sum + Number(item?.progress || 0), 0) / items.length);

  if (items.length === 0) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <p className="font-medium">No learning data available</p>
          <p className="mt-1 text-sm text-muted-foreground">Start adding learning items to see progress.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            Overall learning progress
          </CardTitle>
          <CardDescription>Summary across all learning items.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total progress</span>
              <span className={`font-medium tabular-nums ${getProgressColor(overallProgress)}`}>{overallProgress}%</span>
            </div>
            <Progress value={overallProgress} className="h-2" />
          </div>
          <div className="grid grid-cols-3 gap-4 border-t border-border/60 pt-4 text-center">
            <div>
              <div className="text-lg font-semibold tabular-nums">{items.length}</div>
              <div className="text-xs text-muted-foreground">Total items</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-chart-3">{items.filter((i) => i.completed).length}</div>
              <div className="text-xs text-muted-foreground">Completed</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-chart-2">{items.filter((i) => Number(i?.progress) > 0 && !i.completed).length}</div>
              <div className="text-xs text-muted-foreground">In progress</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {roadmaps.map((roadmap) => {
          const topics = getChildItems(roadmap.id);
          const completedTopics = topics.filter((topic) => topic.completed).length;
          const progress = Number(roadmap.progress || 0);

          return (
            <Card key={roadmap.id} className="border-border/70 shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    {getTypeIcon(roadmap.type)}
                    <span className="truncate">{roadmap.title}</span>
                  </CardTitle>
                  <Badge variant={roadmap.completed ? "secondary" : "outline"}>
                    {roadmap.completed ? "Completed" : "In progress"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className={`font-medium tabular-nums ${getProgressColor(progress)}`}>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                {topics.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Topics</span>
                      <span className="tabular-nums">{completedTopics}/{topics.length} completed</span>
                    </div>
                    <div className="space-y-2">
                      {topics.slice(0, 4).map((topic) => {
                        const tp = Number(topic.progress || 0);
                        return (
                          <div key={topic.id} className="flex items-center gap-2 text-xs">
                            <span className="min-w-0 flex-1 truncate text-muted-foreground">{topic.title}</span>
                            <span className={`w-8 text-right tabular-nums ${getProgressColor(tp)}`}>{tp}%</span>
                            <div className="h-1.5 w-16 rounded-full bg-muted">
                              <div className="h-1.5 rounded-full bg-primary" style={{ width: `${tp}%` }} />
                            </div>
                          </div>
                        );
                      })}
                      {topics.length > 4 && <div className="text-xs text-muted-foreground">+{topics.length - 4} more topics</div>}
                    </div>
                  </div>
                )}

                {roadmap.description && <p className="line-clamp-2 text-sm text-muted-foreground">{roadmap.description}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}