"use client"

import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import confetti from "canvas-confetti"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { ArrowLeft, Copy, Download, Link as LinkIcon, RotateCcw, Send, Share2, Trophy, Users, Volume2, VolumeX, Zap } from "lucide-react"
import { luckyDrawService } from "@/services/lucky-draw"
import type { LuckyDraw } from "@/types/lucky-draw"
import { funAvatar } from "@/lib/lucky-draw-fun"

interface LuckyDrawLobbyProps {
  draw: LuckyDraw
  currentUserId: string
  currentUserName: string
  isHostView: boolean
  onBack?: () => void
}

export function LuckyDrawLobby({ draw, currentUserId, currentUserName, isHostView, onBack }: LuckyDrawLobbyProps) {
  const isHost = draw.hostId === currentUserId
  const isParticipant = draw.participants.some((p) => p.userId === currentUserId)
  const [isJoining, setIsJoining] = useState(false)
  const [isSpinning, setIsSpinning] = useState(false)
  const [copied, setCopied] = useState<"code" | "link" | null>(null)
  const [spinIndex, setSpinIndex] = useState(0)
  const [showReveal, setShowReveal] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [soundOn, setSoundOn] = useState(true)
  const rafRef = useRef<number>(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const lastTickSoundRef = useRef(0)
  const confettiFiredRef = useRef<string | null>(null)
  const soundOnRef = useRef(true)
  const participantsRef = useRef(draw.participants)
  const completingRef = useRef<string | null>(null)
  const seenReactionIds = useRef<Set<string>>(new Set())
  const [floatingReactions, setFloatingReactions] = useState<{ id: string; emoji: string; left: number }[]>([])
  const [chatInput, setChatInput] = useState("")
  const [sendingChat, setSendingChat] = useState(false)
  const [prizeRevealed, setPrizeRevealed] = useState(false)
  const [prompt, setPrompt] = useState<string | null>(null)
  const [cannonCooldown, setCannonCooldown] = useState(false)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastHypeMilestoneRef = useRef(Math.floor((draw.hypeCount || 0) / 10))

  useEffect(() => { soundOnRef.current = soundOn }, [soundOn])
  useEffect(() => { participantsRef.current = draw.participants }, [draw.participants])

  const shareLink = typeof window !== "undefined" ? `${window.location.origin}/lucky-draw?join=${draw.code}` : ""

  const playTick = (progress = 0) => {
    if (!soundOnRef.current || typeof window === "undefined") return
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctx) return
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx()
      const ctx = audioCtxRef.current
      if (ctx.state === "suspended") void ctx.resume()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const theme = draw.soundTheme || "calm"
      osc.type = theme === "arcade" ? "square" : "sine"
      const base = theme === "dramatic" ? 140 : theme === "arcade" ? 330 : 220
      const range = theme === "dramatic" ? 180 : theme === "arcade" ? 420 : 280
      osc.frequency.value = base + progress * range
      gain.gain.value = theme === "dramatic" ? 0.035 : 0.025
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (theme === "dramatic" ? 0.09 : 0.05))
      osc.stop(ctx.currentTime + (theme === "dramatic" ? 0.09 : 0.05))
    } catch {
      // ignore audio errors
    }
  }

  const playFanfare = () => {
    if (!soundOnRef.current || typeof window === "undefined") return
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctx) return
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx()
      const ctx = audioCtxRef.current
      if (ctx.state === "suspended") void ctx.resume()
      const theme = draw.soundTheme || "calm"
      const notes = theme === "dramatic" ? [196, 261.63, 392, 523.25] : theme === "arcade" ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = theme === "arcade" ? "square" : "sine"
        osc.frequency.value = freq
        gain.gain.value = theme === "arcade" ? 0.02 : 0.03
        osc.connect(gain)
        gain.connect(ctx.destination)
        const step = theme === "dramatic" ? 0.14 : 0.09
        const t = ctx.currentTime + i * step
        osc.start(t)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
        osc.stop(t + 0.22)
      })
    } catch {
      // ignore audio errors
    }
  }

  useEffect(() => {
    if (revealTimerRef.current) { clearTimeout(revealTimerRef.current); revealTimerRef.current = null }
    if (draw.status === "completed") {
      setIsSpinning(false)
      completingRef.current = null
      const key = `${draw.id}:${draw.winnerId || draw.winnerName || "done"}`
      if (confettiFiredRef.current === key) {
        setShowReveal(true)
        return
      }
      setShowReveal(false)
      revealTimerRef.current = setTimeout(() => {
        setShowReveal(true)
        if (confettiFiredRef.current !== key) {
          confettiFiredRef.current = key
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.7 }, disableForReducedMotion: true })
          playFanfare()
        }
      }, 1200)
      return () => { if (revealTimerRef.current) clearTimeout(revealTimerRef.current) }
    }
    if (draw.status === "waiting") { completingRef.current = null; setPrizeRevealed(false); setPrompt(null) }
    setShowReveal(false)
  }, [draw.status, draw.winnerId, draw.winnerName, draw.id])

  useEffect(() => {
    const reactions = draw.reactions || []
    if (seenReactionIds.current.size === 0 && reactions.length > 0) {
      reactions.forEach((r) => seenReactionIds.current.add(r.id))
      return
    }
    const fresh = reactions.filter((r) => r.id && !seenReactionIds.current.has(r.id))
    if (fresh.length === 0) return
    fresh.forEach((r) => seenReactionIds.current.add(r.id))
    const items = fresh.slice(-5).map((r) => ({ id: r.id, emoji: r.emoji, left: 20 + Math.random() * 60 }))
    setFloatingReactions((prev) => [...prev, ...items].slice(-12))
    items.forEach((item) => setTimeout(() => setFloatingReactions((prev) => prev.filter((x) => x.id !== item.id)), 2200))
  }, [draw.reactions])

  useEffect(() => {
    if (draw.status !== "drawing") {
      setIsSpinning(false)
      return
    }
    const participants = draw.participants
    if (participants.length === 0) return

    setIsSpinning(true)
    setShowReveal(false)
    const totalTime = 4600
    const start = Date.now()
    let lastTick = 0

    const tick = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / totalTime, 1)
      const interval = 60 + progress * progress * 380
      if (elapsed - lastTick > interval) {
        lastTick = elapsed
        setSpinIndex((i) => (i + 1) % Math.max(participants.length, 1))
        playTick(progress)
      }
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setIsSpinning(false)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [draw.status, draw.id, draw.participants])

  useEffect(() => {
    if (draw.status !== "drawing" || !isHost || !isHostView) return
    if (completingRef.current === draw.id) return
    completingRef.current = draw.id
    const t = setTimeout(async () => {
      try {
        const participants = participantsRef.current
        if (!participants.length) return
        const winner = participants[Math.floor(Math.random() * participants.length)]
        await luckyDrawService.completeDraw(draw.id, winner)
      } catch {
        completingRef.current = null
      }
    }, 4800)
    return () => clearTimeout(t)
  }, [draw.status, draw.id, isHost, isHostView])

  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) {
      setCountdown(null)
      void (async () => {
        try {
          await luckyDrawService.startDraw(draw.id)
          if (isHost && isHostView && completingRef.current !== draw.id) {
            completingRef.current = draw.id
            setTimeout(async () => {
              try {
                const participants = participantsRef.current
                if (participants.length === 0) return
                const winner = participants[Math.floor(Math.random() * participants.length)]
                await luckyDrawService.completeDraw(draw.id, winner)
              } catch (error: any) {
                toast.error(error.message || "Failed to complete draw")
                completingRef.current = null
              }
            }, 4800)
          }
        } catch (error: any) {
          toast.error(error.message || "Failed to start draw")
        }
      })()
      return
    }
    playTick((3 - countdown) / 3)
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000)
    return () => clearTimeout(t)
  }, [countdown, draw.id, isHost, isHostView])

  const handleJoin = async () => {
    if (isParticipant || draw.status !== "waiting") return
    setIsJoining(true)
    try {
      await luckyDrawService.joinDraw(draw.id, { userId: currentUserId, name: currentUserName, joinedAt: new Date() })
      toast.success("You joined the draw")
    } catch (error: any) {
      toast.error(error.message || "Failed to join draw")
    } finally {
      setIsJoining(false)
    }
  }

  const handleLeave = async () => {
    try {
      await luckyDrawService.leaveDraw(draw.id, currentUserId)
      toast.success("You left the draw")
    } catch {
      toast.error("Failed to leave draw")
    }
  }

  const copyToClipboard = async (text: string, kind: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(kind)
      toast.success(kind === "code" ? "Room code copied" : "Invite link copied")
      setTimeout(() => setCopied(null), 2000)
    } catch {
      toast.error("Could not copy to clipboard")
    }
  }

  const handleShare = async () => {
    const shareData = { title: draw.title, text: `Join my lucky draw "${draw.title}" with code ${draw.code}`, url: shareLink }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        await copyToClipboard(shareLink, "link")
      }
    } catch (error: any) {
      if (error?.name !== "AbortError") await copyToClipboard(shareLink, "link")
    }
  }

  const handleShareWinner = async () => {
    const text = `${draw.winnerName} won "${draw.title}"${draw.prize ? ` and got ${draw.prize}` : ""}!`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${draw.title} winner`, text, url: shareLink })
      } else {
        await navigator.clipboard.writeText(text)
        toast.success("Winner message copied")
      }
    } catch (error: any) {
      if (error?.name !== "AbortError") toast.error("Could not share")
    }
  }

  const handleDownloadWinnerCard = async () => {
    if (!draw.winnerName) return
    const W = 1200, H = 630
    const canvas = document.createElement("canvas")
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.fillStyle = "#fafafa"
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(56, 56, W - 112, H - 112)
    ctx.strokeStyle = "#e5e7eb"
    ctx.lineWidth = 1
    ctx.strokeRect(56, 56, W - 112, H - 112)

    ctx.fillStyle = "#6b7280"
    ctx.font = "500 22px sans-serif"
    ctx.fillText("Lucky draw", 96, 112)

    ctx.fillStyle = "#111827"
    ctx.font = "700 64px sans-serif"
    ctx.fillText(draw.winnerName, 96, 290, 720)

    ctx.fillStyle = "#4b5563"
    ctx.font = "30px sans-serif"
    ctx.fillText(draw.title, 96, 345, 720)

    if (draw.prize) {
      ctx.fillStyle = "#6b7280"
      ctx.font = "26px sans-serif"
      ctx.fillText(`Prize: ${draw.prize}`, 96, 392, 720)
    }

    const avatar = funAvatar(draw.winnerId || draw.winnerName)
    ctx.fillStyle = "#f3f4f6"
    ctx.beginPath(); ctx.arc(960, 290, 112, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(960, 290, 112, 0, Math.PI * 2); ctx.stroke()
    ctx.font = "112px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"
    ctx.fillText(avatar.emoji, 960, 296)
    ctx.textAlign = "start"; ctx.textBaseline = "alphabetic"

    ctx.strokeStyle = "#e5e7eb"
    ctx.beginPath(); ctx.moveTo(96, 486); ctx.lineTo(W - 96, 486); ctx.stroke()

    ctx.fillStyle = "#6b7280"
    ctx.font = "22px sans-serif"
    ctx.fillText(`Room ${draw.code}`, 96, 530)
    ctx.fillText(new Date().toLocaleDateString(), 96, 562)

    const link = document.createElement("a")
    link.download = `${draw.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-winner.png`
    link.href = canvas.toDataURL("image/png")
    link.click()
  }

  const handleStartDraw = () => {
    if (draw.participants.length < 2) {
      toast.error("At least 2 participants are required")
      return
    }
    if (countdown !== null || isSpinning || draw.status === "drawing") return
    setCountdown(3)
  }

  const handleReset = async () => {
    try {
      await luckyDrawService.resetDraw(draw.id)
      setShowReveal(false)
    } catch (error: any) {
      toast.error(error.message || "Failed to reset draw")
    }
  }

  const prevParticipantCountRef = useRef(draw.participants.length)

  useEffect(() => {
    const prev = prevParticipantCountRef.current
    const curr = draw.participants.length
    if (curr > prev) {
      const newest = draw.participants[curr - 1]
      if (newest && newest.userId !== currentUserId) toast(`${newest.name} joined the draw`)
    }
    prevParticipantCountRef.current = curr
  }, [draw.participants, currentUserId])

  useEffect(() => {
    const milestone = Math.floor((draw.hypeCount || 0) / 10)
    if (milestone > lastHypeMilestoneRef.current) {
      lastHypeMilestoneRef.current = milestone
      confetti({ particleCount: 40, spread: 55, origin: { y: 0.8 }, disableForReducedMotion: true })
    } else if (milestone < lastHypeMilestoneRef.current) {
      lastHypeMilestoneRef.current = milestone
    }
  }, [draw.hypeCount])

  const sendReaction = async (emoji: string) => {
    try {
      await luckyDrawService.addReaction(draw.id, { emoji, name: currentUserName })
    } catch {
      // ignore reaction failures
    }
  }

  const sendHype = async () => {
    try {
      await luckyDrawService.addHype(draw.id)
    } catch {
      // ignore hype failures
    }
  }

  const handleVote = async (votedForId: string) => {
    if (!isParticipant || draw.status !== "waiting") return
    try {
      await luckyDrawService.voteForWinner(draw.id, currentUserId, votedForId)
      toast.success("Prediction saved")
    } catch {
      toast.error("Failed to save prediction")
    }
  }

  const handleThemeChange = async (theme: "calm" | "dramatic" | "arcade") => {
    try {
      await luckyDrawService.setSoundTheme(draw.id, theme)
    } catch {
      toast.error("Failed to update sound theme")
    }
  }

  const fireCannon = () => {
    if (cannonCooldown) return
    setCannonCooldown(true)
    confetti({ particleCount: 90, spread: 100, origin: { y: 0.75 }, disableForReducedMotion: true })
    setTimeout(() => setCannonCooldown(false), 4000)
  }

  const spinPrompt = () => {
    const prompts = [
      "Winner gives a victory speech in 5 words.",
      "Everyone sends their funniest emoji combo.",
      "Winner picks the next draw title.",
      "Losers do a dramatic slow clap in chat.",
      "Winner shares a lucky tip.",
      "Room votes: rematch now or later?",
      "Winner chooses the next hype chant.",
    ]
    setPrompt(prompts[Math.floor(Math.random() * prompts.length)])
  }

  const sendChat = async (text?: string) => {
    const value = (text ?? chatInput).trim()
    if (!value || sendingChat) return
    setSendingChat(true)
    try {
      await luckyDrawService.addMessage(draw.id, { name: currentUserName, text: value })
      setChatInput("")
    } catch (error: any) {
      toast.error(error?.message || "Failed to send message")
    } finally {
      setSendingChat(false)
    }
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }, [draw.messages?.length])

  const [presenceTick, setPresenceTick] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setPresenceTick(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!currentUserId) return
    const touch = () => { void luckyDrawService.touchPresence(draw.id, currentUserId).catch(() => {}) }
    touch()
    const t = setInterval(touch, 30000)
    return () => clearInterval(t)
  }, [draw.id, currentUserId])

  const initials = (name: string) => name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
  const reelParticipant = draw.status === "completed" && draw.winnerId
    ? draw.participants.find((p) => p.userId === draw.winnerId)
    : draw.participants[spinIndex % Math.max(draw.participants.length, 1)]
  const reelName = draw.status === "completed" && draw.winnerName ? draw.winnerName : reelParticipant?.name || ""
  const reelAvatar = funAvatar(reelParticipant?.userId || reelParticipant?.name || "guest")
  const votes = draw.votes || {}
  const myVote = votes[currentUserId]
  const voteCounts = Object.values(votes).reduce<Record<string, number>>((acc, id) => { acc[id] = (acc[id] || 0) + 1; return acc }, {})
  const correctGuessers = draw.status === "completed" && draw.winnerId ? Object.entries(votes).filter(([, v]) => v === draw.winnerId).map(([k]) => k) : []
  const correctGuesserNames = correctGuessers.map((id) => draw.participants.find((p) => p.userId === id)?.name || "Someone")
  const winnerHistory = draw.winnerHistory || []
  const leaderboard = Object.values(winnerHistory.reduce<Record<string, { winnerId: string; winnerName: string; wins: number }>>((acc, w) => {
    const key = w.winnerId || w.winnerName
    acc[key] = acc[key] ? { ...acc[key], wins: acc[key].wins + 1 } : { winnerId: w.winnerId, winnerName: w.winnerName, wins: 1 }
    return acc
  }, {})).sort((a, b) => b.wins - a.wins)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Lucky draw</h1>
            <p className="text-sm text-muted-foreground">Share the room code and run the draw when everyone is ready.</p>
          </div>
        </div>
        <Badge variant="outline" className="w-fit">
          {draw.status === "waiting" ? "Open" : draw.status === "drawing" ? "Drawing" : "Completed"}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6 min-w-0">
          <Card className="border-border/70 shadow-none">
            <CardContent className="space-y-5 pt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold tracking-tight">{draw.title}</h2>
                  {draw.prize ? (
                    prizeRevealed || (draw.status === "completed" && showReveal) ? (
                      <p className="text-sm text-muted-foreground">Prize: {draw.prize}</p>
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>Mystery prize 🎁</span>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setPrizeRevealed(true)}>Reveal prize</Button>
                      </div>
                    )
                  ) : <p className="text-sm text-muted-foreground">No prize specified</p>}
                </div>
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Host</span>
                  <div>{draw.hostName}</div>
                </div>
              </div>

              <div className="rounded-lg border border-border/70 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Room code</p>
                    <p className="font-mono text-2xl font-semibold tracking-[0.2em] text-foreground">{draw.code}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => copyToClipboard(draw.code, "code")}>
                      <Copy className="h-3.5 w-3.5" />{copied === "code" ? "Copied" : "Copy code"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => copyToClipboard(shareLink, "link")}>
                      <LinkIcon className="h-3.5 w-3.5" />{copied === "link" ? "Copied" : "Copy link"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => void handleShare()}>
                      <Share2 className="h-3.5 w-3.5" />Share
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardContent className="space-y-5 pt-6">
              <div>
                <p className="text-sm font-medium">Draw</p>
                <p className="text-sm text-muted-foreground">
                  {draw.status === "waiting" && "Waiting for the host to start the draw."}
                  {draw.status === "drawing" && "Selecting a winner."}
                  {draw.status === "completed" && "The draw is complete."}
                </p>
              </div>

              <div className="relative mx-auto w-full max-w-md">
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                  <AnimatePresence>
                    {floatingReactions.map((r) => (
                      <motion.div key={r.id} initial={{ opacity: 0, y: 20, scale: 0.8 }} animate={{ opacity: 1, y: -90, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.8, ease: "easeOut" }} className="absolute bottom-2 text-2xl" style={{ left: `${r.left}%` }}>
                        {r.emoji}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                <motion.div animate={isSpinning ? { scale: [1, 1.01, 1] } : { scale: 1 }} transition={isSpinning ? { duration: 0.35, repeat: Infinity } : { duration: 0.2 }} className="flex h-40 items-center justify-center rounded-lg border border-border/70 bg-muted/20 px-6 text-center">
                  <AnimatePresence mode="wait">
                    {countdown !== null ? (
                      <motion.div key={`countdown-${countdown}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} className="space-y-1">
                        <div className="text-5xl font-semibold tabular-nums tracking-tight">{countdown}</div>
                        <p className="text-sm text-muted-foreground">Starting draw...</p>
                      </motion.div>
                    ) : draw.status === "completed" && !showReveal ? (
                      <motion.div key="suspense" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                        <motion.div animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.2, repeat: Infinity }} className="text-xl font-medium tracking-tight">Revealing winner...</motion.div>
                        <p className="text-sm text-muted-foreground">Just a moment</p>
                      </motion.div>
                    ) : draw.status === "completed" && showReveal && draw.winnerName ? (
                      <motion.div key="winner" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-2">
                        <div className={`mx-auto flex size-14 items-center justify-center rounded-full text-3xl ${reelAvatar.bg}`}>
                          {reelAvatar.emoji}
                        </div>
                        <div className="text-2xl font-semibold tracking-tight">{draw.winnerName}</div>
                        <p className="text-sm text-muted-foreground flex items-center justify-center gap-1"><Trophy className="h-3.5 w-3.5" />Winner</p>
                        {correctGuesserNames.length > 0 && <p className="text-xs text-muted-foreground">{correctGuesserNames.length === 1 ? `${correctGuesserNames[0]} guessed it!` : `${correctGuesserNames.length} people guessed it!`}</p>}
                      </motion.div>
                    ) : draw.participants.length > 0 ? (
                      <motion.div key={isSpinning ? spinIndex : "idle"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.12 }} className="space-y-2">
                        <div className={`mx-auto flex size-12 items-center justify-center rounded-full text-2xl ${reelAvatar.bg}`}>
                          {reelAvatar.emoji}
                        </div>
                        <div className="text-xl font-medium tracking-tight">{reelName || "Waiting for participants"}</div>
                        <p className="text-sm text-muted-foreground">{isSpinning ? "Selecting..." : "Ready"}</p>
                      </motion.div>
                    ) : (
                      <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-muted-foreground">
                        No participants yet.
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {isHost && isHostView ? (
                  <>
                    <Button onClick={handleStartDraw} disabled={draw.participants.length < 2 || isSpinning || draw.status === "drawing" || countdown !== null}>
                      {countdown !== null ? `Starting in ${countdown}...` : isSpinning || draw.status === "drawing" ? "Drawing..." : "Start draw"}
                    </Button>
                    {draw.status === "completed" && (
                      <>
                        <Button variant="outline" onClick={handleReset}>
                          <RotateCcw className="h-4 w-4" />Run again
                        </Button>
                        {showReveal && draw.winnerName && (
                          <>
                            <Button variant="outline" onClick={() => void handleShareWinner()}>
                              <Share2 className="h-4 w-4" />Share winner
                            </Button>
                            <Button variant="outline" onClick={() => void handleDownloadWinnerCard()}>
                              <Download className="h-4 w-4" />Download card
                            </Button>
                          </>
                        )}
                      </>
                    )}
                  </>
                ) : draw.status === "completed" && draw.winnerName ? (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <p className="text-sm text-muted-foreground">{showReveal ? <>Winner: <span className="font-medium text-foreground">{draw.winnerName}</span></> : "Revealing winner..."}</p>
                    {showReveal && <Button variant="outline" size="sm" onClick={() => void handleShareWinner()}><Share2 className="h-4 w-4" />Share winner</Button>}
                    {showReveal && <Button variant="outline" size="sm" onClick={() => void handleDownloadWinnerCard()}><Download className="h-4 w-4" />Download card</Button>}
                  </div>
                ) : draw.status === "drawing" || isSpinning ? (
                  <p className="text-sm text-muted-foreground">Drawing in progress...</p>
                ) : countdown !== null ? (
                  <p className="text-sm text-muted-foreground">Draw starting...</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Waiting for the host to start the draw.</p>
                )}
                <Button variant="ghost" size="icon" onClick={() => { setSoundOn((v) => { const next = !v; soundOnRef.current = next; if (next) { try { const Ctx = window.AudioContext || (window as any).webkitAudioContext; if (Ctx) { if (!audioCtxRef.current) audioCtxRef.current = new Ctx(); void audioCtxRef.current.resume(); } } catch {} } return next; }); }} aria-label={soundOn ? "Mute sounds" : "Enable sounds"}>
                  {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {isHost && isHostView && (
                  <div className="flex items-center gap-1 mr-2">
                    <span className="text-xs text-muted-foreground mr-1">Sound</span>
                    {(["calm", "dramatic", "arcade"] as const).map((t) => (
                      <Button key={t} variant={(draw.soundTheme || "calm") === t ? "secondary" : "outline"} size="sm" className="h-7 px-2 text-xs capitalize" onClick={() => void handleThemeChange(t)}>{t}</Button>
                    ))}
                  </div>
                )}
                <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={fireCannon} disabled={cannonCooldown}>{cannonCooldown ? "Cannon cooling..." : "Confetti cannon"}</Button>
                {draw.status === "completed" && showReveal && <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={spinPrompt}>Spin prompt</Button>}
              </div>
              {prompt && draw.status === "completed" && showReveal && (
                <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-center text-sm text-muted-foreground"><span className="font-medium text-foreground">Prompt: </span>{prompt}</div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-muted-foreground mr-1">React</span>
                {["👏", "🎉", "🔥", "😮"].map((emoji) => (
                  <Button key={emoji} variant="outline" size="sm" className="h-8 px-2.5 text-base" onClick={() => void sendReaction(emoji)} aria-label={`Send ${emoji} reaction`}>
                    {emoji}
                  </Button>
                ))}
                <div className="mx-1 h-5 w-px bg-border/70" />
                <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => void sendHype()}>
                  <Zap className="h-3.5 w-3.5" />Hype
                  <motion.span key={draw.hypeCount || 0} initial={{ scale: 1.3, opacity: 0.7 }} animate={{ scale: 1, opacity: 1 }} className="tabular-nums text-muted-foreground">{draw.hypeCount || 0}</motion.span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-border/70 shadow-none">
            <CardContent className="pt-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <h3 className="font-medium">Participants</h3>
                </div>
                <Badge variant="secondary">{draw.participants.length}</Badge>
              </div>

              <div className="space-y-2">
                {draw.participants.map((p, i) => {
                  const isWinner = showReveal && draw.winnerId && draw.winnerId === p.userId
                  const activeId = draw.participants[spinIndex % Math.max(draw.participants.length, 1)]?.userId
                  const isSpotlight = isSpinning && activeId === p.userId
                  const votesFor = voteCounts[p.userId] || 0
                  const isMyPick = myVote === p.userId
                  const isOnline = presenceTick > 0 && Date.now() - (draw.presence?.[p.userId] || 0) < 70000
                  return (
                    <motion.div key={p.userId || i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${isWinner ? "border-chart-3/40 bg-chart-3/5" : isSpotlight ? "border-primary/40 bg-primary/5" : "border-border/60"}`}>
                      <div className="relative">
                        <div className={`flex size-8 items-center justify-center rounded-full text-base ${isSpotlight ? "bg-primary/15" : funAvatar(p.userId || p.name).bg}`}>
                          {funAvatar(p.userId || p.name).emoji}
                        </div>
                        <span className={`absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card ${isOnline ? "bg-emerald-500" : "bg-muted-foreground/40"}`} title={isOnline ? "Online" : "Offline"} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span className="truncate">{p.name}</span>
                          {p.userId === draw.hostId && <span className="text-xs font-normal text-muted-foreground">Host</span>}
                          {p.userId === currentUserId && <span className="text-xs font-normal text-muted-foreground">You</span>}
                        </div>
                        {votesFor > 0 && <div className="text-xs text-muted-foreground">{votesFor} prediction{votesFor !== 1 ? "s" : ""}</div>}
                      </div>
                      {isWinner ? <span className="text-xs text-muted-foreground">Winner</span> : isSpotlight ? <span className="text-xs text-primary">Picking</span> : null}
                      {draw.status === "waiting" && isParticipant && p.userId !== currentUserId && (
                        <Button variant={isMyPick ? "secondary" : "outline"} size="sm" className="h-7 px-2 text-xs" onClick={() => void handleVote(p.userId)}>
                          {isMyPick ? "Picked" : "Pick"}
                        </Button>
                      )}
                    </motion.div>
                  )
                })}
                {draw.participants.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">No participants yet.</div>}
              </div>

              <div className="mt-4">
                {!isParticipant && draw.status === "waiting" ? (
                  <Button className="w-full" onClick={handleJoin} disabled={isJoining}>
                    {isJoining ? "Joining..." : "Join draw"}
                  </Button>
                ) : isParticipant && !isHost && draw.status === "waiting" ? (
                  <Button variant="outline" className="w-full" onClick={handleLeave}>Leave draw</Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardContent className="pt-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-medium">Room chat</h3>
                <span className="text-xs text-muted-foreground">{(draw.messages || []).length}</span>
              </div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {["Good luck everyone!", "I feel lucky today", "No way 😄", "Let's go!"].map((preset) => (
                  <Button key={preset} variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => void sendChat(preset)}>
                    {preset}
                  </Button>
                ))}
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border/60 bg-muted/10 p-3">
                {(draw.messages || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No messages yet. Say something funny.</p>
                ) : (
                  (draw.messages || []).map((m) => (
                    <div key={m.id} className="text-sm">
                      <span className="font-medium text-foreground">{m.name}: </span>
                      <span className="text-muted-foreground break-words">{m.text}</span>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="mt-3 flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={200}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void sendChat(); } }}
                />
                <Button size="icon" onClick={() => void sendChat()} disabled={sendingChat || !chatInput.trim()} aria-label="Send message">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {winnerHistory.length > 0 && (
            <Card className="border-border/70 shadow-none">
              <CardContent className="pt-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-medium">Winner history</h3>
                  <span className="text-xs text-muted-foreground">{winnerHistory.length} draw{winnerHistory.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="space-y-2">
                  {leaderboard.slice(0, 5).map((entry, i) => (
                    <div key={entry.winnerId || entry.winnerName} className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs text-muted-foreground w-4">{i + 1}</span>
                        <span className="truncate font-medium">{entry.winnerName}</span>
                      </div>
                      <span className="text-muted-foreground">{entry.wins} win{entry.wins !== 1 ? "s" : ""}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
