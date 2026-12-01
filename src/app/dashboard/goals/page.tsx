"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Flag, CheckCircle2, Clock, PauseCircle, Trash2, Edit, Target } from "lucide-react";
import { format, differenceInCalendarDays } from "date-fns";
import { toast } from "sonner";
import type { Goal } from "@/types";
import { habitService } from "@/services/habits";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { GoalDialog } from "@/components/goals/goal-dialog";

const statusTone: Record<Goal["status"], string> = {
  active: "text-chart-2 border-chart-2/30 bg-chart-2/10",
  completed: "text-chart-3 border-chart-3/30 bg-chart-3/10",
  paused: "text-chart-4 border-chart-4/30 bg-chart-4/10",
  cancelled: "text-muted-foreground border-border bg-muted/40",
};

export default function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Goal["status"]>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null);

  const loadGoals = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setGoals(await habitService.getGoals());
    } catch (error) {
      console.error(error);
      toast.error("Failed to load goals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadGoals(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    return goals.filter((g) => {
      const matchesSearch = !search || g.title.toLowerCase().includes(search.toLowerCase()) || (g.description || "").toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || g.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [goals, search, statusFilter]);

  const stats = useMemo(() => ({
    total: goals.length,
    active: goals.filter((g) => g.status === "active").length,
    completed: goals.filter((g) => g.status === "completed").length,
    overdue: goals.filter((g) => g.status === "active" && new Date(g.targetDate) < new Date()).length,
  }), [goals]);

  const handleDelete = async () => {
    if (!deletingGoal) return;
    try {
      await habitService.deleteGoal(deletingGoal.id);
      toast.success("Goal moved to trash");
      setDeletingGoal(null);
      await loadGoals();
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete goal");
    }
  };

  const markComplete = async (goal: Goal) => {
    try {
      await habitService.updateGoal(goal.id, { status: "completed", progress: 100 } as any);
      toast.success("Goal marked complete");
      await loadGoals();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update goal");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goals"
        description="Set meaningful goals, track progress, and follow through."
        icon={<Flag className="h-5 w-5" />}
        actions={<Button onClick={() => { setEditingGoal(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />New goal</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total goals" value={stats.total} icon={<Target className="h-4 w-4" />} />
        <StatCard label="Active" value={stats.active} icon={<Clock className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Completed" value={stats.completed} icon={<CheckCircle2 className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="Overdue" value={stats.overdue} icon={<PauseCircle className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input placeholder="Search goals..." value={search} onChange={(e) => setSearch(e.target.value)} className="sm:max-w-xs" />
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Flag className="h-6 w-6" />} title="No goals found" description={goals.length === 0 ? "Create your first goal to start tracking what matters." : "Try adjusting your search or filter."} action={goals.length === 0 ? <Button onClick={() => { setEditingGoal(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Create goal</Button> : undefined} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {filtered.map((goal) => {
            const daysLeft = differenceInCalendarDays(new Date(goal.targetDate), new Date());
            const overdue = goal.status === "active" && daysLeft < 0;
            return (
              <Card key={goal.id} className="border-border/70 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <CardTitle className="text-base font-semibold leading-snug">{goal.title}</CardTitle>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline" className={`capitalize ${statusTone[goal.status]}`}>{goal.status}</Badge>
                        {overdue && <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">Overdue</Badge>}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditingGoal(goal); setDialogOpen(true); }} aria-label="Edit goal"><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingGoal(goal)} aria-label="Delete goal"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {goal.description && <p className="line-clamp-2 text-sm text-muted-foreground">{goal.description}</p>}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Progress</span>
                      <span className="tabular-nums">{goal.progress || 0}%</span>
                    </div>
                    <Progress value={goal.progress || 0} className="h-2" />
                  </div>
                  {goal.milestones && goal.milestones.length > 0 && (
                    <p className="text-xs text-muted-foreground">Milestones: {goal.milestones.filter((m) => m.completed).length}/{goal.milestones.length} done</p>
                  )}
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Target: {format(new Date(goal.targetDate), "MMM d, yyyy")}</span>
                    <span>{goal.status === "completed" ? "Done" : daysLeft >= 0 ? `${daysLeft} days left` : `${Math.abs(daysLeft)} days late`}</span>
                  </div>
                  {goal.status !== "completed" && (
                    <Button variant="outline" size="sm" className="w-full" onClick={() => markComplete(goal)}>
                      <CheckCircle2 className="h-4 w-4" />Mark complete
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <GoalDialog open={dialogOpen} onOpenChange={setDialogOpen} goal={editingGoal} onSaved={loadGoals} />
      <ConfirmDialog open={!!deletingGoal} destructive lockWhilePending onCancel={() => setDeletingGoal(null)} onOpenChange={(o) => !o && setDeletingGoal(null)} onConfirm={handleDelete} />
    </div>
  );
}