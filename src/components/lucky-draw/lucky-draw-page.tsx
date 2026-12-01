"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Copy, Gift, Plus, Ticket, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";
import { luckyDrawService } from "@/services/lucky-draw";
import type { LuckyDraw } from "@/types/lucky-draw";
import { registerIdentity } from "@/lib/lucky-draw-guest";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/empty-state";
import { LuckyDrawLobby } from "./lucky-draw-lobby";



export function LuckyDrawPage() {
  const { user, userProfile } = useAuth();
  const [activeDraw, setActiveDraw] = useState<LuckyDraw | null>(null);
  const [myDraws, setMyDraws] = useState<LuckyDraw[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [prize, setPrize] = useState("");
  const [creating, setCreating] = useState(false);

  const currentUserId = user?.uid || "";
  const currentUserName = userProfile?.displayName || user?.displayName || "Guest";

  useEffect(() => {
    if (!currentUserId) return;
    registerIdentity({ userId: currentUserId, name: currentUserName });
  }, [currentUserId, currentUserName]);

  const loadMyDraws = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const draws = await luckyDrawService.getMyDraws(currentUserId);
      setMyDraws(draws);
    } catch (error) {
      console.error("Failed to load draws", error);
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => { loadMyDraws(); }, [loadMyDraws]);

  useEffect(() => {
    if (!activeDraw?.id) return;
    const unsub = luckyDrawService.listenDraw(activeDraw.id, (draw) => {
      if (!draw) { setActiveDraw(null); return; }
      setActiveDraw(draw);
    });
    return unsub;
  }, [activeDraw?.id]);

  const handleCreate = async () => {
    if (!title.trim()) { toast.error("Please enter a title"); return; }
    setCreating(true);
    try {
      const draw = await luckyDrawService.createDraw({ title: title.trim(), prize: prize.trim() || undefined });
      setCreateOpen(false);
      setTitle("");
      setPrize("");
      toast.success(`Draw created. Share code: ${draw.code}`);
      setActiveDraw(draw);
      loadMyDraws();
    } catch {
      toast.error("Failed to create draw");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async () => {
    const code = joinCode.trim();
    if (!code) { toast.error("Enter a room code"); return; }
    setJoinLoading(true);
    try {
      const draw = await luckyDrawService.getDrawByCode(code);
      if (!draw) { toast.error("No draw found with that code"); return; }
      if (draw.status === "completed") { toast.error("This draw has already finished"); return; }
      setActiveDraw(draw);
      setJoinCode("");
    } catch {
      toast.error("Failed to join draw");
    } finally {
      setJoinLoading(false);
    }
  };

  const initials = (name: string) => name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

  const statusBadge = (status: string) => {
    if (status === "waiting") return <Badge variant="outline">Open</Badge>;
    if (status === "drawing") return <Badge variant="secondary">Drawing</Badge>;
    return <Badge variant="secondary">Completed</Badge>;
  };

  const copyLink = async (draw: LuckyDraw) => {
    const link = `${window.location.origin}/lucky-draw?join=${draw.code}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Invite link copied");
    } catch {
      toast.error("Could not copy invite link");
    }
  };

  if (activeDraw) {
    return (
      <LuckyDrawLobby
        draw={activeDraw}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
        isHostView
        onBack={() => { setActiveDraw(null); loadMyDraws(); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lucky Draw"
        description="Create a room, share the code, and pick a winner."
        icon={<Gift className="h-5 w-5" />}
        actions={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />Create draw</Button>}
      />

      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Ticket className="h-5 w-5" /></div>
            <div>
              <p className="font-medium">Join by code</p>
              <p className="text-sm text-muted-foreground">Enter the room code shared with you.</p>
            </div>
          </div>
          <div className="flex flex-1 gap-2">
            <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="Code, e.g. 7F3QXK" className="font-mono uppercase tracking-wider" onKeyDown={(e) => e.key === "Enter" && handleJoinByCode()} />
            <Button onClick={handleJoinByCode} disabled={joinLoading} variant="outline">{joinLoading ? "Joining..." : "Join"}</Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-base font-semibold">My draws</h2>
        {loading ? (
          <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
        ) : myDraws.length === 0 ? (
          <EmptyState icon={<Gift className="h-6 w-6" />} title="No draws yet" description="Create a draw and share the room code with participants." action={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />Create draw</Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2">
            {myDraws.map((draw) => (
              <motion.div key={draw.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="cursor-pointer border-border/70 shadow-none transition-colors hover:bg-muted/10" onClick={() => setActiveDraw(draw)}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{draw.title}</p>
                        <p className="font-mono text-xs text-muted-foreground">Code: {draw.code}</p>
                      </div>
                      {statusBadge(draw.status)}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{draw.participants.length}</span>
                      {draw.prize && <span className="flex min-w-0 items-center gap-1"><Trophy className="h-3.5 w-3.5" /><span className="truncate">{draw.prize}</span></span>}
                      {draw.status === "completed" && draw.winnerName && <span className="flex items-center gap-1 text-foreground"><Trophy className="h-3.5 w-3.5 text-muted-foreground" />{draw.winnerName}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      {draw.participants.slice(0, 4).map((p, i) => (
                        <Avatar key={p.userId || i} className="size-6">
                          <AvatarFallback className="text-[10px]">{initials(p.name)}</AvatarFallback>
                        </Avatar>
                      ))}
                      {draw.participants.length > 4 && <span className="text-xs text-muted-foreground">+{draw.participants.length - 4}</span>}
                      <Button variant="ghost" size="sm" className="ml-auto" onClick={(e) => { e.stopPropagation(); copyLink(draw); }}>
                        <Copy className="h-3.5 w-3.5" />Copy link
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a lucky draw</DialogTitle>
            <DialogDescription>You will get a room code to share. Guests can join without an account.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="draw-title">Title</Label>
              <Input id="draw-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Team lunch draw" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="draw-prize">Prize (optional)</Label>
              <Input id="draw-prize" value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="Gift card, lunch, etc." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? "Creating..." : "Create and share"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}