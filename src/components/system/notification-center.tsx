"use client";

import { useMemo, useState } from "react";
import { Bell, CalendarClock, AlertTriangle, Check, Clock } from "lucide-react";
import { formatDistanceToNow, isBefore, addDays, addHours } from "date-fns";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { reminderServices } from "@/services/reminders";
import type { Reminder } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

function toDate(value: any): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (typeof value?.toDate === "function") return value.toDate();
  if (typeof value === "string" || typeof value === "number") return new Date(value);
  if (value?.seconds) return new Date(value.seconds * 1000);
  return new Date(value);
}

function reminderDate(r: Reminder): Date {
  return toDate((r.schedule as any)?.dateTime);
}

export function NotificationCenter() {
  const { reminders = [] } = useMainContext();
  const [busyId, setBusyId] = useState<string | null>(null);

  const markDone = async (r: Reminder) => {
    if (!r.id) return;
    setBusyId(r.id);
    try {
      await reminderServices.updateReminder(r.id, { status: "sent" } as any);
      toast.success("Reminder marked as done");
    } catch (e) { console.error(e); toast.error("Failed to update reminder"); }
    finally { setBusyId(null); }
  };

  const snooze = async (r: Reminder, hours: number) => {
    if (!r.id) return;
    setBusyId(r.id);
    try {
      const current = reminderDate(r);
      const next = addHours(current < new Date() ? new Date() : current, hours);
      await reminderServices.updateReminder(r.id, { schedule: { ...r.schedule, dateTime: next } as any } as any);
      toast.success(`Snoozed ${hours >= 24 ? `${hours / 24} day` : `${hours}h`}`);
    } catch (e) { console.error(e); toast.error("Failed to snooze reminder"); }
    finally { setBusyId(null); }
  };

  const items = useMemo(() => {
    const now = new Date();
    return (reminders as Reminder[])
      .filter((r) => r && r.status === "scheduled")
      .map((r) => ({ ...r, _date: reminderDate(r) }))
      .sort((a: any, b: any) => a._date.getTime() - b._date.getTime())
      .slice(0, 12);
  }, [reminders]);

  const urgentCount = useMemo(() => {
    const now = new Date();
    const soon = addDays(now, 1);
    return items.filter((r: any) => isBefore(r._date, soon)).length;
  }, [items]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-9" aria-label="Open notifications">
          <Bell className="h-4 w-4" />
          {urgentCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
              {urgentCount > 9 ? "9+" : urgentCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">Scheduled reminders and upcoming alerts</p>
          </div>
          <Badge variant="secondary">{items.length}</Badge>
        </div>
        <ScrollArea className="max-h-[360px]">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">No scheduled reminders.</div>
          ) : (
            <div className="divide-y divide-border/60">
              {items.map((r: any) => {
                const due = r._date as Date;
                const overdue = isBefore(due, new Date());
                return (
                  <div key={r.id || `${r.title}-${due.getTime()}`} className="space-y-2 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug">{r.title}</p>
                      <Badge variant="outline" className="shrink-0 capitalize">{r.type || "Reminder"}</Badge>
                    </div>
                    {r.description && <p className="line-clamp-2 text-xs text-muted-foreground">{r.description}</p>}
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {overdue ? <AlertTriangle className="h-3.5 w-3.5 text-destructive" /> : <CalendarClock className="h-3.5 w-3.5" />}
                      <span className={overdue ? "text-destructive" : ""}>
                        {overdue ? "Overdue" : "Due"} {formatDistanceToNow(due, { addSuffix: true })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={busyId === r.id} onClick={() => markDone(r)}>
                        <Check className="h-3.5 w-3.5" />Done
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" disabled={busyId === r.id} onClick={() => snooze(r, 24)}>
                        <Clock className="h-3.5 w-3.5" />Snooze 1d
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}