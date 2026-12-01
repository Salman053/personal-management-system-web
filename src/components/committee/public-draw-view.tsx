"use client";

import React, { useEffect, useState } from "react";
import { Search, ShieldCheck, Trophy, Sparkles, Check, Clock } from "lucide-react";
import { getCommitteePublicData, listenCommitteePublicData, PublicCommitteeData } from "@/services/committee";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CommitteeLiveDrawSection } from "@/components/committee/committee-live-draw-section";

interface PublicDrawViewProps {
  initialCommitteeId?: string;
}

export function PublicDrawView({ initialCommitteeId }: PublicDrawViewProps) {
  const [searchId, setSearchId] = useState(initialCommitteeId || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicCommitteeData | null>(null);
  const [live, setLive] = useState(false);

  const fetchPublicData = async (id: string) => {
    if (!id.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getCommitteePublicData(id.trim());
      if (result) {
        setData(result);
        setLive(true);
      } else {
        setError("Committee record not found. Please check the Committee ID.");
        setData(null);
        setLive(false);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load committee details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!live || !data?.committee?.id) return;
    const unsub = listenCommitteePublicData(data.committee.id, (updated) => setData(updated));
    return unsub;
  }, [live, data?.committee?.id]);

  useEffect(() => {
    if (initialCommitteeId) fetchPublicData(initialCommitteeId);
     
  }, [initialCommitteeId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPublicData(searchId);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-4 text-center">
          <Badge variant="outline" className="gap-1.5"><ShieldCheck className="h-3.5 w-3.5" />Public committee portal</Badge>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Committee transparency tracker</h1>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">Enter a Committee ID to view payments, payouts, and live draw status. No login required.</p>
          </div>
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-md gap-2">
            <Input placeholder="Enter committee ID" value={searchId} onChange={(e) => setSearchId(e.target.value)} />
            <Button type="submit" disabled={loading}><Search className="h-4 w-4" />{loading ? "Loading..." : "Search"}</Button>
          </form>
        </div>

        {error && <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center text-sm text-destructive">{error}</div>}

        {data && (
          <div className="space-y-6">
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">Active committee</Badge>
                      {live && <Badge variant="outline" className="gap-1.5"><span className="size-1.5 rounded-full bg-chart-3" />Live</Badge>}
                    </div>
                    <CardTitle className="text-2xl font-semibold">{data.committee.name}</CardTitle>
                    {data.committee.description && <CardDescription>{data.committee.description}</CardDescription>}
                  </div>
                  <div className="rounded-lg border border-border/60 bg-muted/20 p-4 sm:min-w-[220px]">
                    <p className="text-xs text-muted-foreground">Monthly contribution</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">{data.committee.currency} {data.committee.monthlyContribution.toLocaleString()}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Total pool: {data.committee.currency} {(data.committee.monthlyContribution * data.committee.totalDurationMonths).toLocaleString()}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-border/60 p-3"><p className="text-xs text-muted-foreground">Members</p><p className="mt-1 text-lg font-semibold tabular-nums">{data.members.length}</p></div>
                <div className="rounded-lg border border-border/60 p-3"><p className="text-xs text-muted-foreground">Duration</p><p className="mt-1 text-lg font-semibold tabular-nums">{data.committee.totalDurationMonths} months</p></div>
                <div className="rounded-lg border border-border/60 p-3"><p className="text-xs text-muted-foreground">Draw mechanism</p><p className="mt-1 text-lg font-semibold">{data.committee.drawMechanism === "bidding" ? "Bidding" : "Lucky draw"}</p></div>
                <div className="rounded-lg border border-border/60 p-3"><p className="text-xs text-muted-foreground">Completed payouts</p><p className="mt-1 text-lg font-semibold tabular-nums">{data.payouts.length}</p></div>
              </CardContent>
            </Card>

            <CommitteeLiveDrawSection committeeId={data.committee.id} committeeName={data.committee.name} />

            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold"><Trophy className="h-4 w-4 text-muted-foreground" />Monthly payout winners</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: data.committee.totalDurationMonths }).map((_, idx) => {
                    const mNum = idx + 1;
                    const payout = data.payouts.find((p) => p.monthNumber === mNum);
                    return (
                      <div key={mNum} className={`rounded-lg border p-3 ${payout ? "border-chart-3/30 bg-chart-3/5" : "border-border/60"}`}>
                        <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Month {mNum}</span>{payout && <Badge variant="secondary">Winner</Badge>}</div>
                        {payout ? (
                          <div className="mt-2">
                            <p className="font-medium">{payout.recipientName}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">{data.committee.currency} {payout.netPayoutAmount.toLocaleString()}</p>
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-muted-foreground">Draw pending</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold"><Sparkles className="h-4 w-4 text-muted-foreground" />Member payment transparency</CardTitle>
                <CardDescription>Live payment status for all participants.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table className="min-w-full text-sm">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Member</TableHead>
                        {Array.from({ length: data.committee.totalDurationMonths }).map((_, i) => {
                          const d = new Date(data.committee.startMonth);
                          d.setMonth(d.getMonth() + i);
                          return <TableHead key={i + 1} className="min-w-[110px] text-center">M{i + 1} <span className="text-muted-foreground">({d.toLocaleDateString("en-US", { month: "short" })})</span></TableHead>;
                        })}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.members.map((member) => (
                        <TableRow key={member.id}>
                          <TableCell className="font-medium">{member.name}</TableCell>
                          {Array.from({ length: data.committee.totalDurationMonths }).map((_, i) => {
                            const mNum = i + 1;
                            const payment = data.payments.find((p) => p.memberId === member.id && p.monthNumber === mNum);
                            const isPaid = payment?.status === "paid";
                            return (
                              <TableCell key={mNum} className="text-center">
                                {isPaid ? (
                                  <Badge variant="secondary" className="gap-1 text-[11px] text-chart-3"><Check className="h-3 w-3" />Paid</Badge>
                                ) : (
                                  <Badge variant="outline" className="gap-1 text-[11px]"><Clock className="h-3 w-3" />Pending</Badge>
                                )}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}