"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Gift, Trophy, Sparkles, Crown, Users, Copy } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { luckyDrawService } from "@/services/lucky-draw";
import type { LuckyDraw } from "@/types/lucky-draw";
import { DrawReel } from "@/components/lucky-draw/draw-reel";
import { getGuestId } from "@/lib/lucky-draw-guest";

interface CommitteeLiveDrawSectionProps {
  committeeId: string;
  committeeName: string;
}

const AVATAR_COLORS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];
const CONFETTI_COLORS = ["#6b7280", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

export function CommitteeLiveDrawSection({ committeeId, committeeName }: CommitteeLiveDrawSectionProps) {
  const [draws, setDraws] = useState<LuckyDraw[]>([]);
  const [activeDraw, setActiveDraw] = useState<LuckyDraw | null>(null);
  const [loading, setLoading] = useState(true);
  const previousStatus = useRef<string>("");
  const previousWinnerId = useRef<string | null>(null);
  const confettiFired = useRef(false);

  const fireConfetti = () => {
    const end = Date.now() + 3000;
    const frame = () => {
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors: CONFETTI_COLORS });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors: CONFETTI_COLORS });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  };

  useEffect(() => {
    setLoading(true);
    const unsub = luckyDrawService.listenDrawsByCommittee(committeeId, (list) => {
      setDraws(list);
      const latest = list[0] || null;
      setActiveDraw((prev) => {
        if (!latest) return null;
        if (!prev) return latest;
        const prevIsActive = prev.status !== "completed";
        const latestIsActive = latest.status !== "completed";
        if (latestIsActive) return latest;
        if (prevIsActive) return prev;
        return latest;
      });
      setLoading(false);
    });
    return () => { setLoading(false); unsub(); };
  }, [committeeId]);

  useEffect(() => {
    if (!activeDraw?.id) return;
    const unsub = luckyDrawService.listenDraw(activeDraw.id, (updated) => {
      if (!updated) return;
      const wasCompleted = previousStatus.current === "completed";
      const isNowCompleted = updated.status === "completed";
      const hasWinner = updated.winnerId && updated.winnerName;
      const winnerChanged = previousWinnerId.current !== updated.winnerId;
      if (isNowCompleted && hasWinner && (wasCompleted !== isNowCompleted || winnerChanged) && !confettiFired.current) {
        fireConfetti();
        confettiFired.current = true;
        setTimeout(() => { confettiFired.current = false; }, 5000);
      }
      previousStatus.current = updated.status;
      previousWinnerId.current = updated.winnerId || null;
      setActiveDraw(updated);
      setDraws((prev) => [updated, ...prev.filter((d) => d.id !== updated.id)].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
    });
    return unsub;
  }, [activeDraw?.id]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/committee-portal?id=${committeeId}`);
      toast.success("Portal link copied");
    } catch { toast.error("Could not copy link"); }
  };

  const initials = (name: string) => name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
  const statusLabel = activeDraw?.status === "waiting" ? "Open" : activeDraw?.status === "drawing" ? "Drawing..." : "Completed";

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold"><Gift className="h-4 w-4 text-muted-foreground" />Live lucky draw</CardTitle>
            <CardDescription>Realtime draw updates for {committeeName}.</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={copyLink}><Copy className="h-4 w-4" />Copy portal link</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading ? (
          <div className="flex justify-center py-10"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
        ) : activeDraw ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 p-4">
              <div>
                <p className="font-medium">{activeDraw.title}</p>
                <p className="font-mono text-xs text-muted-foreground">Room code: {activeDraw.code}</p>
              </div>
              <Badge variant={activeDraw.status === "completed" ? "secondary" : "outline"}>{statusLabel}</Badge>
            </div>

            <div className="flex justify-center py-2"><DrawReel draw={activeDraw} /></div>

            <p className="text-center text-sm text-muted-foreground">
              {activeDraw.status === "completed" ? "Winner declared. See the winners wall below." : activeDraw.status === "drawing" ? "The draw is in progress." : "Waiting for the admin to start the draw."}
            </p>

            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium"><Users className="h-4 w-4 text-muted-foreground" />Participants <Badge variant="secondary">{activeDraw.participants.length}</Badge></div>
              <div className="flex flex-wrap gap-2">
                {activeDraw.participants.map((p, i) => (
                  <div key={p.userId || i} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${activeDraw.winnerId === p.userId ? "border-chart-3/40 bg-chart-3/5" : "border-border/60"}`}>
                    <Avatar className="size-6"><AvatarFallback className={`text-[10px] text-primary-foreground ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>{initials(p.name)}</AvatarFallback></Avatar>
                    <span className="font-medium">{p.name}</span>
                    {p.userId === activeDraw.hostId && <Crown className="h-3 w-3 text-chart-4" />}
                    {activeDraw.winnerId === p.userId && <Trophy className="h-3 w-3 text-chart-3" />}
                  </div>
                ))}
                {activeDraw.participants.length === 0 && <span className="text-sm text-muted-foreground">No participants yet.</span>}
              </div>
            </div>
          </>
        ) : (
          <div className="py-10 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Sparkles className="h-6 w-6" /></div>
            <p className="font-medium">No live draw yet</p>
            <p className="mt-1 text-sm text-muted-foreground">When the admin starts a draw for {committeeName}, it will appear here.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}