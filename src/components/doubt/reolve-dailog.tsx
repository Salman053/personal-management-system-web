"use client";

import { useEffect, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { Doubt } from "@/types";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface ResolveDoubtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doubt: Doubt;
  currentResolution?: string;
}

export function ResolveDoubtDialog({ open, onOpenChange, doubt, currentResolution }: ResolveDoubtDialogProps) {
  const [resolution, setResolution] = useState(currentResolution || "");
  const [sources, setSources] = useState(Array.isArray(doubt?.sources) ? doubt.sources.join(", ") : "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setResolution(currentResolution || "");
      setSources(Array.isArray(doubt?.sources) ? doubt.sources.join(", ") : "");
    }
  }, [open, currentResolution, doubt?.sources]);

  const handleResolve = async () => {
    if (resolution.trim().length < 3) {
      toast.warning("Please add a short resolution explanation");
      return;
    }
    setLoading(true);
    try {
      await updateDoc(doc(db, "doubts", doubt.id), {
        isResolved: true,
        resolutionExplanation: resolution.trim(),
        sources: sources ? sources.split(",").map((s) => s.trim()).filter(Boolean) : [],
        resolvedAt: new Date(),
        updatedAt: new Date(),
        status: "resolved",
      });
      toast.success("Doubt resolved");
      onOpenChange(false);
    } catch (err) {
      console.error("Error resolving doubt:", err);
      toast.error("Failed to resolve doubt");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Resolve doubt</DialogTitle>
          <DialogDescription>{doubt?.title}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="resolution">Resolution explanation</Label>
            <Textarea id="resolution" placeholder="How did you solve it?" value={resolution} onChange={(e) => setResolution(e.target.value)} rows={4} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sources">Sources (comma separated URLs)</Label>
            <Textarea id="sources" rows={2} placeholder="https://docs..., https://video..." value={sources} onChange={(e) => setSources(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleResolve} disabled={loading}>{loading ? "Saving..." : "Resolve"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}