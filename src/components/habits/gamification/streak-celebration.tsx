"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Flame, Star, Trophy, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface StreakCelebrationProps {
  streak: number;
  isNewRecord?: boolean;
  onClose: () => void;
}

export function StreakCelebration({ streak, isNewRecord, onClose }: StreakCelebrationProps) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const end = Date.now() + 2500;
    const colors = ["#6b7280", "#3b82f6", "#10b981", "#f59e0b"];
    const frame = () => {
      confetti({ particleCount: 2, angle: 60, spread: 55, origin: { x: 0 }, colors });
      confetti({ particleCount: 2, angle: 120, spread: 55, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, []);

  const milestone = streak >= 365
    ? { message: "Incredible. A full year.", Icon: Trophy }
    : streak >= 100
      ? { message: "Century club.", Icon: Trophy }
      : streak >= 30
        ? { message: "One month strong.", Icon: Flame }
        : streak >= 7
          ? { message: "One week streak.", Icon: Zap }
          : { message: "Great start.", Icon: Star };

  if (!show) return null;
  const { Icon, message } = milestone;

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm" onClick={() => { setShow(false); onClose(); }}>
        <motion.div initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 8 }} className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
          <Card className="border-border/70 shadow-lg">
            <CardContent className="space-y-5 p-8 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><Icon className="h-7 w-7" /></div>
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold">{streak} day streak</h2>
                <p className="text-sm text-muted-foreground">{message}</p>
                {isNewRecord && <p className="text-sm font-medium text-chart-3">New personal record</p>}
              </div>
              <p className="text-sm text-muted-foreground">+{Math.min(streak * 2, 100)} XP bonus</p>
              <Button onClick={() => { setShow(false); onClose(); }} className="w-full">Keep going</Button>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}