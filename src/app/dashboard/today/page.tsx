"use client";

import { useEffect, useMemo, useState } from "react";
import { format, isSameDay, startOfDay, differenceInCalendarDays } from "date-fns";
import { CalendarCheck, CheckSquare, Target, CreditCard, Wrench, Cake, Bell } from "lucide-react";
import { useMainContext } from "@/contexts/app-context";
import { subscriptionsService } from "@/services/subscriptions";
import { maintenanceService } from "@/services/maintenance";
import { contactsService } from "@/services/contacts";
import type { Contact, MaintenanceServiceRecord, Subscription, Reminder } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function toDate(value: any): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (typeof value?.toDate === "function") return value.toDate();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function Section({ title, icon, count, children }: { title: string; icon: React.ReactNode; count: number; children: React.ReactNode }) {
  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">{icon}{title}</CardTitle>
          <Badge variant="secondary">{count}</Badge>
        </div>
      </CardHeader>
      <CardContent>{count === 0 ? <p className="text-sm text-muted-foreground">Nothing here for today.</p> : <div className="space-y-2">{children}</div>}</CardContent>
    </Card>
  );
}

function Row({ title, meta, tone }: { title: string; meta: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
      <p className="truncate text-sm font-medium">{title}</p>
      <span className={`shrink-0 text-xs ${tone || "text-muted-foreground"}`}>{meta}</span>
    </div>
  );
}

export default function TodayPage() {
  const { dailyTasks = [], habits = [], habitEntries = [], reminders = [] } = useMainContext();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceServiceRecord[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    subscriptionsService.getSubscriptions().then(setSubscriptions).catch(() => {});
    maintenanceService.getServiceRecords().then(setMaintenance).catch(() => {});
    contactsService.getContacts().then(setContacts).catch(() => {});
  }, []);

  const today = startOfDay(new Date());

  const dueTasks = useMemo(() => dailyTasks.filter((t: any) => t.status !== "completed" && (t.dueDate ? differenceInCalendarDays(startOfDay(toDate(t.dueDate)), today) <= 0 : true)).slice(0, 8), [dailyTasks, today]);
  const habitsToday = useMemo(() => {
    const doneIds = new Set(habitEntries.filter((e: any) => e.completed && isSameDay(toDate(e.date?.toDate?.() || e.date), today)).map((e: any) => e.habitId));
    return habits.filter((h: any) => h.active !== false && !doneIds.has(h.id)).slice(0, 8);
  }, [habits, habitEntries, today]);
  const renewalsToday = useMemo(() => subscriptions.filter((s) => s.status === "active" && differenceInCalendarDays(startOfDay(new Date(s.nextRenewalDate)), today) <= 0).slice(0, 8), [subscriptions, today]);
  const maintenanceDue = useMemo(() => maintenance.filter((m) => m.status !== "completed" && m.dueDate && differenceInCalendarDays(startOfDay(new Date(m.dueDate)), today) <= 0).slice(0, 8), [maintenance, today]);
  const birthdaysToday = useMemo(() => contacts.filter((c) => c.birthday).filter((c) => { const b = toDate(c.birthday); return b.getMonth() === today.getMonth() && b.getDate() === today.getDate(); }).slice(0, 8), [contacts, today]);
  const overdueReminders = useMemo(() => (reminders as Reminder[]).filter((r) => r.status === "scheduled" && startOfDay(toDate(r.schedule?.dateTime)) <= today).slice(0, 8), [reminders, today]);

  return (
    <div className="space-y-6">
      <PageHeader title="Today" description={`${format(today, "EEEE, MMMM d, yyyy")} · What needs your attention.`} icon={<CalendarCheck className="h-5 w-5" />} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-2">
        <Section title="Tasks to do" icon={<CheckSquare className="h-4 w-4 text-muted-foreground" />} count={dueTasks.length}>
          {dueTasks.map((t: any) => <Row key={t.id} title={t.title} meta={t.dueDate ? format(toDate(t.dueDate), "MMM d") : "No due date"} tone={t.dueDate && startOfDay(toDate(t.dueDate)) < today ? "text-destructive" : undefined} />)}
        </Section>

        <Section title="Habits left today" icon={<Target className="h-4 w-4 text-muted-foreground" />} count={habitsToday.length}>
          {habitsToday.map((h: any) => <Row key={h.id} title={h.title || h.name} meta={h.category || "Habit"} />)}
        </Section>

        <Section title="Renewals due" icon={<CreditCard className="h-4 w-4 text-muted-foreground" />} count={renewalsToday.length}>
          {renewalsToday.map((s) => <Row key={s.id} title={s.name} meta={`${s.currency} ${s.amount.toLocaleString()}`} tone={startOfDay(new Date(s.nextRenewalDate)) < today ? "text-destructive" : undefined} />)}
        </Section>

        <Section title="Maintenance due" icon={<Wrench className="h-4 w-4 text-muted-foreground" />} count={maintenanceDue.length}>
          {maintenanceDue.map((m) => <Row key={m.id} title={`${m.serviceType} · ${m.assetName}`} meta={m.dueDate ? format(new Date(m.dueDate), "MMM d") : "Due"} tone={m.status === "overdue" || (m.dueDate && startOfDay(new Date(m.dueDate)) < today) ? "text-destructive" : undefined} />)}
        </Section>

        <Section title="Birthdays today" icon={<Cake className="h-4 w-4 text-muted-foreground" />} count={birthdaysToday.length}>
          {birthdaysToday.map((c) => <Row key={c.id} title={c.name} meta={c.relationship || "Contact"} />)}
        </Section>

        <Section title="Reminders due" icon={<Bell className="h-4 w-4 text-muted-foreground" />} count={overdueReminders.length}>
          {overdueReminders.map((r) => <Row key={r.id || r.title} title={r.title} meta={format(toDate(r.schedule?.dateTime), "MMM d, h:mm a")} tone={startOfDay(toDate(r.schedule?.dateTime)) < today ? "text-destructive" : undefined} />)}
        </Section>
      </div>
    </div>
  );
}