"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, CalendarClock, Repeat, Trash2, Edit, PauseCircle, PlayCircle } from "lucide-react";
import { format, differenceInCalendarDays } from "date-fns";
import { toast } from "sonner";
import type { Subscription } from "@/types";
import { subscriptionsService } from "@/services/subscriptions";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { SubscriptionDialog } from "./subscription-dialog";

function monthlyEquivalent(sub: Subscription): number {
  const amt = Number(sub.amount || 0);
  switch (sub.billingCycle) {
    case "weekly": return amt * 4.33;
    case "monthly": return amt;
    case "quarterly": return amt / 3;
    case "yearly": return amt / 12;
    default: return amt;
  }
}

const statusTone: Record<Subscription["status"], string> = {
  active: "text-chart-3 border-chart-3/30 bg-chart-3/10",
  paused: "text-chart-4 border-chart-4/30 bg-chart-4/10",
  cancelled: "text-muted-foreground border-border bg-muted/40",
};

export function SubscriptionsManager() {
  const { user } = useAuth();
  const [items, setItems] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [deleting, setDeleting] = useState<Subscription | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try { setItems(await subscriptionsService.getSubscriptions()); }
    catch (e) { console.error(e); toast.error("Failed to load subscriptions"); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => {
    const active = items.filter((s) => s.status === "active");
    const monthly = active.reduce((sum, s) => sum + monthlyEquivalent(s), 0);
    const dueSoon = active.filter((s) => { const d = differenceInCalendarDays(new Date(s.nextRenewalDate), new Date()); return d >= 0 && d <= 7; }).length;
    return { active: active.length, monthly, dueSoon };
  }, [items]);

  const handleDelete = async () => {
    if (!deleting) return;
    try { await subscriptionsService.deleteSubscription(deleting.id); toast.success("Subscription moved to trash"); setDeleting(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to delete subscription"); }
  };

  const toggleStatus = async (sub: Subscription) => {
    try {
      await subscriptionsService.updateSubscription(sub.id, { status: sub.status === "active" ? "paused" : "active" } as any);
      await load();
    } catch (e) { console.error(e); toast.error("Failed to update subscription"); }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <StatCard label="Active subscriptions" value={stats.active} icon={<Repeat className="h-4 w-4" />} />
        <StatCard label="Estimated monthly" value={`Rs. ${Math.round(stats.monthly).toLocaleString()}`} icon={<CalendarClock className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Due in 7 days" value={stats.dueSoon} icon={<CalendarClock className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
      </div>

      <div className="flex justify-end">
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add subscription</Button>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={<Repeat className="h-6 w-6" />} title="No subscriptions tracked" description="Add recurring bills and subscriptions to track renewals and monthly cost." action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add subscription</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {items.map((sub) => {
            const days = differenceInCalendarDays(new Date(sub.nextRenewalDate), new Date());
            const dueSoon = sub.status === "active" && days >= 0 && days <= 7;
            return (
              <Card key={sub.id} className="border-border/70 shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <CardTitle className="text-base font-semibold">{sub.name}</CardTitle>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline" className={`capitalize ${statusTone[sub.status]}`}>{sub.status}</Badge>
                        <Badge variant="secondary" className="capitalize">{sub.billingCycle}</Badge>
                        {dueSoon && <Badge variant="outline" className="text-chart-4 border-chart-4/30 bg-chart-4/10">Due soon</Badge>}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => toggleStatus(sub)} aria-label={sub.status === "active" ? "Pause subscription" : "Activate subscription"}>
                        {sub.status === "active" ? <PauseCircle className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditing(sub); setDialogOpen(true); }} aria-label="Edit subscription"><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(sub)} aria-label="Delete subscription"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">{sub.currency} {sub.amount.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Next renewal</span><span>{format(new Date(sub.nextRenewalDate), "MMM d, yyyy")}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Category</span><span>{sub.category}</span></div>
                  {sub.paymentMethod && <div className="flex justify-between"><span className="text-muted-foreground">Payment</span><span>{sub.paymentMethod}</span></div>}
                  {sub.notes && <p className="pt-1 text-xs text-muted-foreground line-clamp-2">{sub.notes}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <SubscriptionDialog open={dialogOpen} onOpenChange={setDialogOpen} subscription={editing} onSaved={load} />
      <ConfirmDialog open={!!deleting} destructive lockWhilePending onCancel={() => setDeleting(null)} onOpenChange={(o) => !o && setDeleting(null)} onConfirm={handleDelete} />
    </div>
  );
}