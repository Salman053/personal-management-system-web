export type LuckyDrawStatus = "waiting" | "drawing" | "completed"

export interface LuckyDrawParticipant {
  userId: string
  name: string
  email?: string
  phone?: string
  memberId?: string
  joinedAt: Date
}

export interface LuckyDrawReaction {
  id: string
  emoji: string
  name: string
  at: number
}

export interface LuckyDrawMessage {
  id: string
  name: string
  text: string
  at: number
}

export interface LuckyDrawWinnerHistoryItem {
  winnerId: string
  winnerName: string
  prize?: string
  at: number
}

export interface LuckyDraw {
  id: string
  code: string
  codeLower: string
  hostId: string
  hostName: string
  title: string
  prize?: string
  status: LuckyDrawStatus
  participants: LuckyDrawParticipant[]
  reactions?: LuckyDrawReaction[]
  messages?: LuckyDrawMessage[]
  votes?: Record<string, string>
  winnerHistory?: LuckyDrawWinnerHistoryItem[]
  presence?: Record<string, number>
  soundTheme?: "calm" | "dramatic" | "arcade"
  hypeCount?: number
  winnerId?: string
  winnerName?: string
  // Committee-linked draws
  committeeId?: string
  monthNumber?: number
  roomKey?: string
  currency?: string
  potAmount?: number
  drawStartedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface CreateLuckyDrawInput {
  title: string
  prize?: string
}
