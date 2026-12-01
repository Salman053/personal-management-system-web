"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { luckyDrawService } from "@/services/lucky-draw"
import type { LuckyDraw } from "@/types/lucky-draw"
import { LuckyDrawLobby } from "@/components/lucky-draw/lucky-draw-lobby"
import {
  getGuestId,
  getGuestName,
  setGuestName,
  registerIdentity,
} from "@/lib/lucky-draw-guest"
import { Gift } from "lucide-react"

type Stage = "landing" | "enter-name" | "lobby"

export function PublicLuckyDrawPage() {
  const searchParams = useSearchParams()
  const [stage, setStage] = useState<Stage>("landing")
  const [draw, setDraw] = useState<LuckyDraw | null>(null)
  const [inviteCode, setInviteCode] = useState("")
  const [codeInput, setCodeInput] = useState("")
  const [nameInput, setNameInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [joining, setJoining] = useState(false)
  const initialCode = useRef<string | null>(null)
  const autoJoinAttempted = useRef(false)

  // Prefill code from ?join=CODE
  useEffect(() => {
    const code = searchParams.get("join")
    if (code) {
      initialCode.current = code
      setInviteCode(code)
      setCodeInput(code)
    }
  }, [searchParams])

  // If a returning guest already has a name, jump straight to enter-name
  useEffect(() => {
    const storedName = getGuestName()
    if (storedName) {
      setNameInput(storedName)
    }
  }, [])

  const lookupDraw = async (code: string) => {
    const c = code.trim().toUpperCase()
    if (!c) {
      toast.error("Enter a room code")
      return null
    }
    setLoading(true)
    try {
      const found = await luckyDrawService.getDrawByCode(c)
      if (!found) {
        toast.error("No draw found with that code")
        return null
      }
      if (found.status === "completed") {
        toast.error("This draw has already finished")
        return null
      }
      setInviteCode(found.code)
      setDraw(found)
      return found
    } catch (error) {
      toast.error("Failed to find draw")
      return null
    } finally {
      setLoading(false)
    }
  }

  const handleFindRoom = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const found = await lookupDraw(codeInput)
    if (found) {
      if (getGuestName()) {
        // Returning guest with saved name - straight to lobby
        await enterLobby(found, getGuestName())
      } else {
        setStage("enter-name")
      }
    }
  }

  const enterLobby = async (d: LuckyDraw, name: string) => {
    if (!name.trim()) {
      toast.error("Enter your name")
      return null
    }
    setJoining(true)
    try {
      setGuestName(name.trim())
      const identity = registerIdentity({ name: name.trim() })
      if (d.status === "waiting" && !d.participants.some((p) => p.userId === identity.userId)) {
        await luckyDrawService.joinDraw(d.id, {
          userId: identity.userId,
          name: identity.name,
          joinedAt: new Date(),
        })
      }
      setStage("lobby")
      setDraw(d)
      return d
    } catch (error) {
      toast.error("Failed to join room")
      return null
    } finally {
      setJoining(false)
    }
  }

  const handleEnter = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!nameInput.trim()) {
      toast.error("Enter your name")
      return
    }
    if (!draw) {
      // Fallback: try to find by code again
      const found = await lookupDraw(inviteCode)
      if (found) await enterLobby(found, nameInput)
      return
    }
    await enterLobby(draw, nameInput)
  }

  const handleDirectLink = async () => {
    if (!initialCode.current) return
    const found = await lookupDraw(initialCode.current)
    if (found) {
      if (getGuestName()) {
        await enterLobby(found, getGuestName())
      } else {
        setStage("enter-name")
      }
    }
  }

  // Auto-attempt direct link join once
  useEffect(() => {
    const code = searchParams.get("join")
    if (!code || autoJoinAttempted.current) return
    autoJoinAttempted.current = true
    initialCode.current = code
    void handleDirectLink()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // Real-time: keep lobby in sync with draw operations (joins, drawing, winner)
  useEffect(() => {
    if (stage !== "lobby" || !draw?.id) return
    const unsub = luckyDrawService.listenDraw(draw.id, (next) => {
      if (!next) return
      setDraw(next)
    })
    return unsub
  }, [stage, draw?.id])

  const guestId = getGuestId()
  const isAlreadyIn =
    draw?.participants.some((p) => p.userId === guestId) ?? false

  return (
    <div className="min-h-screen app-backdrop">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
        {/* Auto-join: lobby view */}
        {stage === "lobby" && draw ? (
          <LuckyDrawLobby
            draw={draw}
            currentUserId={getGuestId()}
            currentUserName={getGuestName() || "Guest"}
            isHostView={false}
          />
        ) : (
          <>
            <div className="text-center space-y-4 mb-10">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-border/70 bg-card text-foreground">
                <Gift className="h-7 w-7" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                Join a lucky draw
              </h1>
              <p className="text-muted-foreground max-w-md mx-auto text-sm sm:text-base">
                Enter the room code you received, add your name, and wait for the host to start the draw.
              </p>

              <div className="flex items-center justify-center gap-2 flex-wrap pt-2 text-sm text-muted-foreground">
                <span className="rounded-full border border-border/70 bg-card px-3 py-1">1. Enter code</span>
                <span className="rounded-full border border-border/70 bg-card px-3 py-1">2. Join room</span>
                <span className="rounded-full border border-border/70 bg-card px-3 py-1">3. Watch draw</span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {/* Step 1: Enter code */}
              {stage === "landing" && (
                <motion.div
                  key="code"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card className="border-border/70 shadow-none">
                    <CardContent className="p-6 sm:p-8 text-center space-y-5">
                      <div>
                        <p className="text-sm font-medium">Room code</p>
                        <p className="text-sm text-muted-foreground">Enter the code shared by the host.</p>
                      </div>
                      <form onSubmit={handleFindRoom} className="flex flex-col sm:flex-row gap-3">
                        <Input
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                          placeholder="e.g. 7F3QXK"
                          className="h-11 text-center uppercase font-mono text-lg tracking-[0.25em]"
                          autoFocus
                        />
                        <Button type="submit" className="h-11 sm:px-6">
                          {loading ? "Finding room..." : "Join room"}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Step 2: Enter name */}
              {stage === "enter-name" && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card className="border-border/70 shadow-none overflow-hidden">
                    <div className="border-b border-border/60 px-6 py-4 text-center">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Joining room</p>
                      <p className="font-mono text-xl font-semibold tracking-[0.25em]">{inviteCode}</p>
                    </div>
                    <CardContent className="p-6 sm:p-8 space-y-5">
                      <div className="text-center">
                        <h2 className="text-lg font-semibold">Your name</h2>
                        <p className="text-sm text-muted-foreground mt-1">This is how other participants will see you.</p>
                      </div>
                      <form onSubmit={handleEnter} className="space-y-4">
                        <Input
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="Your name"
                          className="h-11 text-center"
                          autoFocus
                        />
                        <Button type="submit" className="w-full h-11" disabled={joining}>
                          {joining ? "Joining..." : "Join room"}
                        </Button>
                      </form>
                      {draw && isAlreadyIn && (
                        <p className="text-center text-sm text-muted-foreground">You’re already in this room.</p>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  )
}