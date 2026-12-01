"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Copy, Link as LinkIcon, Share2, Sparkles, Trophy, RotateCcw, Users, Crown } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { luckyDrawService } from "@/services/lucky-draw";
import type { LuckyDraw } from "@/types/lucky-draw";
import type { CommitteeMember } from "@/types/committee";
import { DrawReel } from "@/components/lucky-draw/draw-reel";
import { registerIdentity } from "@/lib/lucky-draw-guest";

interface CommitteeDrawDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  committeeId: string;
  committeeName: string;
  monthNumber: number;
  currency: string;
  totalPoolAmount: number;
  eligibleMembers: CommitteeMember[];
  onWinnerConfirmed: (winnerMember: CommitteeMember) => Promise<void>;
}

const AVATAR_COLORS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];
const CONFETTI_COLORS = ["#6b7280", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

export function CommitteeDrawDialog({ open, onOpenChange, committeeId, committeeName, monthNumber, currency, totalPoolAmount, eligibleMembers, onWinnerConfirmed }: CommitteeDrawDialogProps) {
  const [draw, setDraw] = useState<LuckyDraw | null>(null);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [savingWinner, setSavingWinner] = useState(false);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const hasInitialized = useRef(false);

  const shareLink = typeof window !== "undefined" ? `${window.location.origin}/committee-portal?id=${committeeId}` : "";

  useEffect(() => {
    if (!open || hasInitialized.current) return;
    hasInitialized.current = true;
    const init = async () => {
      setLoading(true);
      try {
        registerIdentity({ name: "Admin" });
        const room = await luckyDrawService.createCommitteeDraw({
          committeeId, monthNumber, committeeName, currency, potAmount: totalPoolAmount,
          members: eligibleMembers.map((m) => ({ id: m.id, name: m.name, phone: m.phone })),
        });
        setDraw(room);
      } catch (error) {
        console.error(error);
        toast.error("Failed to set up the lucky draw room");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [open, committeeId, monthNumber, committeeName, currency, totalPoolAmount, eligibleMembers]);

  useEffect(() => {
    if (!draw?.id) return;
    const unsub = luckyDrawService.listenDraw(draw.id, (updated) => { if (updated) setDraw(updated); });
    return unsub;
  }, [draw?.id]);

  const fireConfetti = () => {
    const end = Date.now() + 3000;
    const frame = () => {
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors: CONFETTI_COLORS });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors: CONFETTI_COLORS });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  };

  const handleStartDraw = async () => {
    if (!draw || starting) return;
    if (draw.participants.length < 2) { toast.error("Need at least 2 eligible members to start"); return; }
    setStarting(true);
    try {
      await luckyDrawService.startDraw(draw.id);
      setTimeout(async () => {
        const winner = draw.participants[Math.floor(Math.random() * draw.participants.length)];
        await luckyDrawService.completeDraw(draw.id, winner);
        setStarting(false);
      }, 4800);
    } catch (error) {
      console.error(error);
      setStarting(false);
      toast.error("Failed to start draw");
    }
  };

  const handleConfirmWinner = async () => {
    if (!draw?.winnerId) return;
    setSavingWinner(true);
    try {
      const memberId = draw.winnerId.replace("member_", "");
      const winnerMember = eligibleMembers.find((m) => m.id === memberId);
      if (winnerMember) {
        await onWinnerConfirmed(winnerMember);
        fireConfetti();
        toast.success(`${winnerMember.name} is the Month ${monthNumber} winner`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to record winner");
    } finally {
      setSavingWinner(false);
    }
  };

  const handleReset = async () => {
    if (!draw) return;
    await luckyDrawService.resetDraw(draw.id);
    toast.success("Draw reset. Ready for another round.");
  };

  const copyToClipboard = async (text: string, kind: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      toast.success(kind === "code" ? "Room code copied" : "Portal link copied");
      setTimeout(() => setCopied(null), 2000);
    } catch { toast.error("Could not copy to clipboard"); }
  };

  const initials = (name: string) => name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
  const showReveal = draw?.status === "completed" && !!draw?.winnerName;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="text-center sm:text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Trophy className="h-6 w-6" /></div>
          <DialogTitle>Month {monthNumber} lucky draw</DialogTitle>
          <DialogDescription>{currency} {totalPoolAmount.toLocaleString()} pool, {eligibleMembers.length} eligible members</DialogDescription>
        </DialogHeader>

        {loading && !draw ? (
          <div className="flex flex-col items-center gap-3 py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /><p className="text-sm text-muted-foreground">Setting up the room...</p></div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-lg border border-dashed border-border/80 bg-muted/20 p-4 text-center">
              <p className="mb-2 text-xs text-muted-foreground">Members can watch live on the portal</p>
              <p className="font-mono text-2xl font-semibold tracking-[0.2em]">{draw?.code}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(draw?.code || "", "code")}><Copy className="h-3.5 w-3.5" />{copied === "code" ? "Copied" : "Copy code"}</Button>
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(shareLink, "link")}><LinkIcon className="h-3.5 w-3.5" />{copied === "link" ? "Copied" : "Copy link"}</Button>
                <Button variant="outline" size="sm" onClick={() => { const text = encodeURIComponent(`${committeeName} - Month ${monthNumber} lucky draw is live: ${shareLink}`); window.open(`https://wa.me/?text=${text}`, "_blank"); }}><Share2 className="h-3.5 w-3.5" />WhatsApp</Button>
              </div>
            </div>

            <div className="flex justify-center"><DrawReel draw={draw} /></div>

            <div className="flex flex-col items-center gap-3">
              <Badge variant={draw?.status === "completed" ? "secondary" : "outline"}>
                {draw?.status === "waiting" ? "Open" : draw?.status === "drawing" ? "Drawing..." : "Completed"}
              </Badge>
              {!showReveal ? (
                <Button onClick={handleStartDraw} disabled={starting || (draw?.participants.length || 0) < 2}>
                  <Sparkles className="h-4 w-4" />{starting ? "Drawing..." : "Start draw"}
                </Button>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="outline" onClick={handleReset}><RotateCcw className="h-4 w-4" />Play again</Button>
                  <Button onClick={handleConfirmWinner} disabled={savingWinner}><Trophy className="h-4 w-4" />{savingWinner ? "Recording..." : "Confirm winner"}</Button>
                </div>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium"><Users className="h-4 w-4 text-muted-foreground" />Eligible members <Badge variant="secondary">{draw?.participants.length}</Badge></div>
              <div className="grid max-h-40 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {(draw?.participants || []).map((p, i) => (
                  <div key={p.userId || i} className={`flex items-center gap-2 rounded-lg border p-2 ${draw?.winnerId === p.userId ? "border-chart-3/40 bg-chart-3/5" : "border-border/60"}`}>
                    <Avatar className="size-7"><AvatarFallback className={`text-[10px] text-primary-foreground ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>{initials(p.name)}</AvatarFallback></Avatar>
                    <span className="flex-1 truncate text-xs font-medium">{p.name}</span>
                    {draw?.winnerId === p.userId && <Crown className="h-3.5 w-3.5 text-chart-4" />}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}