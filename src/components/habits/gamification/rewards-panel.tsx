"use client";

import { useState } from "react";
import { Gift } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Badge as BadgeType, Achievement } from "@/types";
import { AchievementBadge } from "./achievement-badge";

interface RewardsPanelProps {
  badges: BadgeType[];
  achievements: Achievement[];
  availableRewards: string[];
  onClaimReward: (rewardId: string) => void;
}

export function RewardsPanel({ badges, achievements, availableRewards, onClaimReward }: RewardsPanelProps) {
  const [claimedRewards, setClaimedRewards] = useState<string[]>([]);
  const completedAchievements = achievements.filter((a) => a.completed);
  const inProgressAchievements = achievements.filter((a) => !a.completed);
  const rewardsList = [
    { id: "theme-unlock", name: "Dark ocean theme", description: "Unlock a dark ocean theme", cost: 500 },
    { id: "custom-colors", name: "Custom colors", description: "Customize your habit colors", cost: 200 },
    { id: "advanced-stats", name: "Advanced analytics", description: "Unlock detailed habit analytics", cost: 1000 },
    { id: "habit-templates", name: "Habit templates", description: "Access pre-made habit templates", cost: 300 },
  ];

  const handleClaimReward = (rewardId: string) => {
    setClaimedRewards((prev) => [...prev, rewardId]);
    onClaimReward(rewardId);
  };

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold"><Gift className="h-4 w-4 text-muted-foreground" />Rewards and achievements</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="achievements">
          <TabsList>
            <TabsTrigger value="achievements">Achievements</TabsTrigger>
            <TabsTrigger value="badges">Badges</TabsTrigger>
            <TabsTrigger value="rewards">Rewards</TabsTrigger>
          </TabsList>

          <TabsContent value="achievements" className="space-y-5 pt-4">
            <div className="space-y-3">
              <p className="text-sm font-medium">Completed ({completedAchievements.length})</p>
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
                {completedAchievements.map((achievement) => (
                  <div key={achievement.id} className="space-y-1 text-center">
                    <AchievementBadge achievement={achievement} size="md" />
                    <p className="text-[11px] font-medium leading-tight">{achievement.name}</p>
                  </div>
                ))}
                {completedAchievements.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No completed achievements yet.</p>}
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-medium">In progress ({inProgressAchievements.length})</p>
              <div className="space-y-2">
                {inProgressAchievements.map((achievement) => (
                  <div key={achievement.id} className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
                    <AchievementBadge achievement={achievement} size="sm" showProgress />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{achievement.name}</p>
                      <p className="text-xs text-muted-foreground">{achievement.description}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="tabular-nums">{achievement.progress}/{achievement.target}</span>
                        <Badge variant="secondary" className="text-[11px]">+{achievement.xpReward} XP</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="badges" className="pt-4">
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
              {badges.map((badge) => (
                <div key={badge.id} className="space-y-1 text-center">
                  <AchievementBadge badge={badge} size="md" />
                  <p className="text-[11px] font-medium leading-tight">{badge.name}</p>
                </div>
              ))}
              {badges.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No badges yet.</p>}
            </div>
          </TabsContent>

          <TabsContent value="rewards" className="space-y-3 pt-4">
            {rewardsList.map((reward) => {
              const isClaimed = claimedRewards.includes(reward.id);
              const isAvailable = availableRewards.includes(reward.id);
              return (
                <motion.div key={reward.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 p-3">
                  <div>
                    <p className="text-sm font-medium">{reward.name}</p>
                    <p className="text-xs text-muted-foreground">{reward.description}</p>
                    <div className="mt-1 flex gap-2"><Badge variant="outline" className="text-[11px]">{reward.cost} XP</Badge>{isClaimed && <Badge variant="secondary" className="text-[11px]">Claimed</Badge>}</div>
                  </div>
                  {isClaimed ? <Button disabled size="sm" variant="secondary">Claimed</Button> : isAvailable ? <Button size="sm" onClick={() => handleClaimReward(reward.id)}>Claim</Button> : <Button disabled size="sm" variant="outline">Locked</Button>}
                </motion.div>
              );
            })}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}