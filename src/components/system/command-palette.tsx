"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, CalendarCheck, FolderOpen, DollarSign, Users, Target, Flag, BookOpen,
  CheckSquare, Box, StickyNote, BookUser, Wrench, Gift, FileStack, BarChart3, Settings, Plus, Search
} from "lucide-react";
import { useMainContext } from "@/contexts/app-context";
import { notesService } from "@/services/notes";
import { contactsService } from "@/services/contacts";
import { habitService } from "@/services/habits";
import type { Note, Contact, Goal } from "@/types";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";

interface Props {
  onNewNote: () => void;
  onNewGoal: () => void;
}

const pages = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Today", href: "/dashboard/today", icon: CalendarCheck },
  { name: "Projects", href: "/dashboard/projects", icon: FolderOpen },
  { name: "Finances", href: "/dashboard/finances", icon: DollarSign },
  { name: "Committees", href: "/dashboard/committees", icon: Users },
  { name: "Habits", href: "/dashboard/habits", icon: Target },
  { name: "Goals", href: "/dashboard/goals", icon: Flag },
  { name: "Learning", href: "/dashboard/learning", icon: BookOpen },
  { name: "Task Planner", href: "/dashboard/daily-tasks", icon: CheckSquare },
  { name: "Doubt Box", href: "/dashboard/doubt", icon: Box },
  { name: "Notes", href: "/dashboard/notes", icon: StickyNote },
  { name: "Contacts", href: "/dashboard/contacts", icon: BookUser },
  { name: "Maintenance", href: "/dashboard/maintenance", icon: Wrench },
  { name: "Lucky Draw", href: "/dashboard/lucky-draw", icon: Gift },
  { name: "Templates", href: "/dashboard/templates", icon: FileStack },
  { name: "Reports", href: "/dashboard/reports", icon: BarChart3 },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export function CommandPalette({ onNewNote, onNewGoal }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const router = useRouter();
  const { projects = [], dailyTasks = [], habits = [], learning = [], doubts = [], committees = [] } = useMainContext();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    if (!open) return;
    notesService.getNotes().then(setNotes).catch(() => {});
    contactsService.getContacts().then(setContacts).catch(() => {});
    habitService.getGoals().then(setGoals).catch(() => {});
  }, [open]);

  const run = (fn: () => void) => {
    setOpen(false);
    setQuery("");
    fn();
  };

  const q = query.toLowerCase().trim();
  const match = useCallback((text?: string) => !q || (text || "").toLowerCase().includes(q), [q]);
  const filteredPages = q ? pages.filter((p) => match(p.name)) : pages;
  const quickActions = [
    { id: "new-note", label: "New note", run: onNewNote },
    { id: "new-goal", label: "New goal", run: onNewGoal },
    { id: "new-finance", label: "Add finance record", run: () => router.push("/dashboard/finances") },
    { id: "new-maintenance", label: "Add maintenance service", run: () => router.push("/dashboard/maintenance") },
  ].filter((a) => !q || match(a.label));

  const filtered = useMemo(() => {
    if (!q) return { projects: [], tasks: [], habits: [], learning: [], doubts: [], committees: [], notes: [], contacts: [], goals: [] };
    return {
      projects: projects.filter((p: any) => match(p.name)).slice(0, 5),
      tasks: dailyTasks.filter((t: any) => match(t.title)).slice(0, 5),
      habits: habits.filter((h: any) => match(h.title || h.name)).slice(0, 5),
      learning: learning.filter((l: any) => match(l.title || l.name)).slice(0, 5),
      doubts: doubts.filter((d: any) => match(d.title)).slice(0, 5),
      committees: committees.filter((c: any) => match(c.name)).slice(0, 5),
      notes: notes.filter((n) => match(n.title) || match(n.content)).slice(0, 5),
      contacts: contacts.filter((c) => match(c.name) || match(c.email) || match(c.phone)).slice(0, 5),
      goals: goals.filter((g) => match(g.title)).slice(0, 5),
    };
  }, [q, match, projects, dailyTasks, habits, learning, doubts, committees, notes, contacts, goals]);

  const hasResults = Object.values(filtered).some((arr) => arr.length > 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-muted/50 sm:flex"
        aria-label="Open command palette"
      >
        <Search className="h-4 w-4" />
        <span>Search...</span>
        <kbd className="pointer-events-none ml-2 hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium lg:inline-flex">Ctrl K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex size-9 items-center justify-center rounded-md border border-input bg-background text-muted-foreground transition-colors hover:bg-muted/50 sm:hidden"
        aria-label="Open command palette"
      >
        <Search className="h-4 w-4" />
      </button>
      <CommandDialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQuery(""); }} title="Command Palette" description="Search pages and actions" shouldFilter={false}>
        <CommandInput placeholder="Search pages, tasks, notes, contacts..." value={query} onValueChange={setQuery} />
        <CommandList>
          {q && !hasResults && filteredPages.length === 0 && quickActions.length === 0 && (
            <CommandEmpty>No results found.</CommandEmpty>
          )}

          {quickActions.length > 0 && (
            <CommandGroup heading="Quick actions">
              {quickActions.map((a) => (
                <CommandItem key={a.id} value={a.label} onSelect={() => run(a.run)}>
                  <Plus className="mr-2 h-4 w-4" />{a.label}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {quickActions.length > 0 && filteredPages.length > 0 && <CommandSeparator />}
          {filteredPages.length > 0 && (
            <CommandGroup heading="Pages">
              {filteredPages.map((page) => {
                const Icon = page.icon;
                return (
                  <CommandItem key={page.href} value={`page ${page.name}`} onSelect={() => run(() => router.push(page.href))}>
                    <Icon className="mr-2 h-4 w-4" />
                    {page.name}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}

          {filtered.notes.length > 0 && <><CommandSeparator /><CommandGroup heading="Notes">{filtered.notes.map((n) => <CommandItem key={n.id} value={`note ${n.title}`} onSelect={() => run(() => router.push("/dashboard/notes"))}><StickyNote className="mr-2 h-4 w-4" />{n.title}</CommandItem>)}</CommandGroup></>}
          {filtered.goals.length > 0 && <><CommandSeparator /><CommandGroup heading="Goals">{filtered.goals.map((g) => <CommandItem key={g.id} value={`goal ${g.title}`} onSelect={() => run(() => router.push("/dashboard/goals"))}><Flag className="mr-2 h-4 w-4" />{g.title}</CommandItem>)}</CommandGroup></>}
          {filtered.contacts.length > 0 && <><CommandSeparator /><CommandGroup heading="Contacts">{filtered.contacts.map((c) => <CommandItem key={c.id} value={`contact ${c.name}`} onSelect={() => run(() => router.push("/dashboard/contacts"))}><BookUser className="mr-2 h-4 w-4" />{c.name}</CommandItem>)}</CommandGroup></>}
          {filtered.projects.length > 0 && <><CommandSeparator /><CommandGroup heading="Projects">{filtered.projects.map((p: any) => <CommandItem key={p.id} value={`project ${p.name}`} onSelect={() => run(() => router.push(`/dashboard/projects/${p.id}`))}><FolderOpen className="mr-2 h-4 w-4" />{p.name}</CommandItem>)}</CommandGroup></>}
          {filtered.tasks.length > 0 && <><CommandSeparator /><CommandGroup heading="Tasks">{filtered.tasks.map((t: any) => <CommandItem key={t.id} value={`task ${t.title}`} onSelect={() => run(() => router.push(`/dashboard/daily-tasks/${t.id}`))}><CheckSquare className="mr-2 h-4 w-4" />{t.title}</CommandItem>)}</CommandGroup></>}
          {filtered.habits.length > 0 && <><CommandSeparator /><CommandGroup heading="Habits">{filtered.habits.map((h: any) => <CommandItem key={h.id} value={`habit ${h.title || h.name}`} onSelect={() => run(() => router.push("/dashboard/habits"))}><Target className="mr-2 h-4 w-4" />{h.title || h.name}</CommandItem>)}</CommandGroup></>}
          {filtered.learning.length > 0 && <><CommandSeparator /><CommandGroup heading="Learning">{filtered.learning.map((l: any) => <CommandItem key={l.id} value={`learning ${l.title || l.name}`} onSelect={() => run(() => router.push("/dashboard/learning"))}><BookOpen className="mr-2 h-4 w-4" />{l.title || l.name}</CommandItem>)}</CommandGroup></>}
          {filtered.doubts.length > 0 && <><CommandSeparator /><CommandGroup heading="Doubts">{filtered.doubts.map((d: any) => <CommandItem key={d.id} value={`doubt ${d.title}`} onSelect={() => run(() => router.push("/dashboard/doubt"))}><Box className="mr-2 h-4 w-4" />{d.title}</CommandItem>)}</CommandGroup></>}
          {filtered.committees.length > 0 && <><CommandSeparator /><CommandGroup heading="Committees">{filtered.committees.map((c: any) => <CommandItem key={c.id} value={`committee ${c.name}`} onSelect={() => run(() => router.push(`/dashboard/committees/${c.id}`))}><Users className="mr-2 h-4 w-4" />{c.name}</CommandItem>)}</CommandGroup></>}
        </CommandList>
      </CommandDialog>
    </>
  );
}