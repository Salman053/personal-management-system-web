"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock, Repeat, Wrench, CreditCard } from "lucide-react";
import { format, startOfDay, differenceInCalendarDays } from "date-fns";
import { useAuth } from "@/contexts/auth-context";
import { subscriptionsService } from "@/services/subscriptions";
import { recurringTransactionsService } from "@/services/recurring-transactions";
import { maintenanceService } from "@/services/maintenance";
import type { Subscription, RecurringTransaction, MaintenanceServiceRecord } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";

type DueItem = {
  id: string;
  date: Date;
  title: string;
  subtitle: string;
  amount?: string;
  kind: "subscription" | "recurring" | "maintenance";
};

const kindMeta = {
  subscription: { label: "Subscription", icon: CreditCard },
  recurring: { label: "Recurring", icon: Repeat },
  maintenance: { label: "Maintenance", icon: Wrench },
};

export function UpcomingDues() {
  const { user } = useAuth();
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [rules, setRules] = useState<RecurringTransaction[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      subscriptionsService.getSubscriptions().catch(() => []),
      recurringTransactionsService.getRules().catch(() => []),
      maintenanceService.getServiceRecords().catch(() => []),
    ]).then(([s, r, m]) => { setSubs(s); setRules(r); setMaintenance(m); })
      .finally(() => setLoading(false));
  }, [user]);

  const items = useMemo(() => {
    const now = startOfDay(new Date());
    const out: DueItem[] = [];
    subs.filter((s) => s.status === "active").forEach((s) => {
      out.push({ id: `sub-${s.id}`, date: new Date(s.nextRenewalDate), title: s.name, subtitle: `${s.billingCycle} subscription`, amount: `${s.currency} ${s.amount.toLocaleString()}`, kind: "subscription" });
    });
    rules.filter((r) => r.active).forEach((r) => {
      out.push({ id: `rec-${r.id}`, date: new Date(r.nextDate), title: r.category, subtitle: `${r.frequency} ${r.type.toLowerCase()}`, amount: `${r.currency} ${r.amount.toLocaleString()}`, kind: "recurring" });
    });
    maintenance.filter((m) => m.status !== "completed" && m.dueDate).forEach((m) => {
      out.push({ id: `mnt-${m.id}`, date: new Date(m.dueDate as Date), title: m.serviceType, subtitle: m.assetName, amount: m.cost != null ? `Rs. ${m.cost.toLocaleString()}` : undefined, kind: "maintenance" });
    });
    return out
      .filter((i) => differenceInCalendarDays(startOfDay(i.date), now) >= -1)
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(0, 30);
  }, [subs, rules, maintenance]);

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold"><CalendarClock className="h-4 w-4 text-muted-foreground" />Upcoming dues & schedules</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex h-40 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={<CalendarClock className="h-6 w-6" />} title="No upcoming dues" description="Active subscriptions, recurring rules, and maintenance schedules will appear here." />
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const meta = kindMeta[item.kind];
              const Icon = meta.icon;
              const days = differenceInCalendarDays(startOfDay(item.date), startOfDay(new Date()));
              const overdue = days < 0;
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.subtitle} · {format(item.date, "MMM d, yyyy")}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.amount && <span className="text-sm font-medium tabular-nums">{item.amount}</span>}
                    <Badge variant="outline" className={overdue ? "text-destructive border-destructive/30 bg-destructive/10" : ""}>{overdue ? "Overdue" : days === 0 ? "Today" : `${days}d`}</Badge>
                    <Badge variant="secondary" className="hidden sm:inline-flex">{meta.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}