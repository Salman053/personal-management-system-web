"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Doubt } from "@/types";
import { formatDate } from "@/lib/date-utility";

interface DoubtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onResolve: (doubt: Doubt) => void;
  doubt: Doubt;
}

export function DoubtView({ open, onOpenChange, onResolve, doubt }: DoubtDialogProps) {
  if (!doubt) return null;

  const statusTone: Record<string, string> = {
    open: "text-chart-4 border-chart-4/30 bg-chart-4/10",
    in_review: "text-chart-2 border-chart-2/30 bg-chart-2/10",
    resolved: "text-chart-3 border-chart-3/30 bg-chart-3/10",
  };
  const priorityTone: Record<string, string> = {
    Low: "",
    Medium: "text-chart-2 border-chart-2/30",
    High: "text-chart-4 border-chart-4/30",
    Critical: "text-destructive border-destructive/30",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{doubt.title}</DialogTitle>
          <DialogDescription>Created {formatDate(doubt.createdAt)}{doubt.updatedAt ? ` · Updated ${formatDate(doubt.updatedAt)}` : ""}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className={`capitalize ${statusTone[doubt.status] || ""}`}>{doubt.status.replace("_", " ")}</Badge>
            <Badge variant="outline" className={`capitalize ${priorityTone[doubt.priority] || ""}`}>Priority: {doubt.priority}</Badge>
            <Badge variant="secondary" className="capitalize">{doubt.category}</Badge>
          </div>

          {doubt.details && (
            <div className="space-y-1">
              <p className="text-sm font-medium">Details</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{doubt.details}</p>
            </div>
          )}

          {doubt.tags && doubt.tags.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Tags</p>
              <div className="flex flex-wrap gap-2">{doubt.tags.map((tag) => <Badge key={tag} variant="secondary">#{tag}</Badge>)}</div>
            </div>
          )}

          {doubt.isResolved ? (
            <div className="rounded-lg border border-chart-3/30 bg-chart-3/5 p-4 space-y-3">
              <p className="text-sm font-medium text-chart-3">Resolution</p>
              <p className="text-sm whitespace-pre-wrap">{doubt.resolutionExplanation}</p>
              {doubt.sources && doubt.sources.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Sources</p>
                  <ul className="space-y-1 text-sm">
                    {doubt.sources.map((src, idx) => (
                      <li key={idx}><a href={src} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 break-all">{src}</a></li>
                    ))}
                  </ul>
                </div>
              )}
              {doubt.resolvedAt && <p className="text-xs text-muted-foreground">Resolved on {formatDate(doubt.resolvedAt)}</p>}
            </div>
          ) : (
            <div className="flex justify-end border-t border-border/60 pt-4">
              <Button onClick={() => onResolve(doubt)}>Resolve doubt</Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}