"use client";

import { useState } from "react";
import Link from "next/link";
import { Users, User, Calendar, Award, Copy, Check, ExternalLink, Trash2, Edit3 } from "lucide-react";
import { Committee } from "@/types/committee";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CommitteeCardProps {
  committee: Committee;
  memberCount: number;
  paidThisMonthCount?: number;
  onEdit?: (committee: Committee) => void;
  onDelete?: (id: string) => void;
}

export function CommitteeCard({ committee, onEdit, onDelete }: CommitteeCardProps) {
  const [copied, setCopied] = useState(false);
  const isSolo = committee.mode === "solo";
  const totalPool = (committee.monthlyContribution * committee.totalDurationMonths).toLocaleString();
  const monthlyAmount = committee.monthlyContribution.toLocaleString();

  const copyPublicLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/committee-portal?id=${committee.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border-border/70 shadow-none transition-colors hover:bg-muted/10">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isSolo ? "secondary" : "default"} className="gap-1">
                {isSolo ? <User className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                {isSolo ? "Solo savings" : "Group committee"}
              </Badge>
              <Badge variant="outline" className="capitalize">{committee.status}</Badge>
            </div>
            <CardTitle className="text-base font-semibold">{committee.name}</CardTitle>
          </div>
          <div className="flex items-center gap-1">
            {onEdit && (
              <Button variant="ghost" size="icon" className="size-8" onClick={() => onEdit(committee)} aria-label="Edit committee">
                <Edit3 className="h-4 w-4" />
              </Button>
            )}
            {onDelete && (
              <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => onDelete(committee.id)} aria-label="Delete committee">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {committee.description && <p className="line-clamp-2 text-sm text-muted-foreground">{committee.description}</p>}
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
          <div>
            <p className="text-xs text-muted-foreground">Monthly</p>
            <p className="mt-1 font-semibold tabular-nums">{committee.currency} {monthlyAmount}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total pool</p>
            <p className="mt-1 font-semibold tabular-nums">{committee.currency} {totalPool}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{committee.totalDurationMonths} months</span>
          {!isSolo && <span className="flex items-center gap-1"><Award className="h-3.5 w-3.5" />{committee.drawMechanism === "bidding" ? "Bidding" : "Lucky draw"}</span>}
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2 border-t border-border/60 pt-4">
        <Button variant="outline" size="sm" onClick={copyPublicLink}>
          {copied ? <Check className="h-4 w-4 text-chart-3" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Share"}
        </Button>
        <Button size="sm" asChild>
          <Link href={`/dashboard/committees/${committee.id}`}>
            View details <ExternalLink className="h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}