"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Habit } from "@/types/index";

interface HabitCalendarProps {
  habits: Habit[];
  onToggleCompletion: (habitId: string, date: Date, completed: boolean) => void;
}

export function HabitCalendar({ habits, onToggleCompletion }: HabitCalendarProps) {
  const [selectedHabit, setSelectedHabit] = useState<string>(habits[0]?.id || "");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [toggled, setToggled] = useState<Set<string>>(new Set());

  const selectedHabitData = habits.find((h) => h.id === selectedHabit);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: (Date | null)[] = [];
    for (let i = 0; i < firstDay.getDay(); i++) days.push(null);
    for (let day = 1; day <= lastDay.getDate(); day++) days.push(new Date(year, month, day));
    return days;
  };

  const keyFor = (date: Date) => `${selectedHabit}:${date.toISOString().split("T")[0]}`;

  const handleDateClick = (date: Date) => {
    if (!selectedHabitData) return;
    const k = keyFor(date);
    const nextCompleted = !toggled.has(k);
    setToggled((prev) => {
      const copy = new Set(prev);
      if (nextCompleted) copy.add(k);
      else copy.delete(k);
      return copy;
    });
    onToggleCompletion(selectedHabitData.id, date, nextCompleted);
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() + (direction === "prev" ? -1 : 1));
      return next;
    });
  };

  const days = getDaysInMonth(currentDate);
  const monthYear = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (habits.length === 0) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Calendar className="h-6 w-6" /></div>
          <p className="font-medium">No habits to display</p>
          <p className="mt-1 text-sm text-muted-foreground">Create some habits first to see the calendar view.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Habit calendar</CardTitle>
            <CardDescription>Select a habit and tap a date to log completion.</CardDescription>
          </div>
          <Select value={selectedHabit} onValueChange={setSelectedHabit}>
            <SelectTrigger className="w-full sm:w-[260px]"><SelectValue placeholder="Select a habit" /></SelectTrigger>
            <SelectContent>
              {habits.map((habit) => (
                <SelectItem key={habit.id} value={habit.id}>
                  <span className="mr-2">{habit.icon}</span>{habit.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="outline" size="icon" onClick={() => navigateMonth("prev")} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button>
          <h3 className="text-sm font-semibold">{monthYear}</h3>
          <Button variant="outline" size="icon" onClick={() => navigateMonth("next")} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button>
        </div>

        <div className="overflow-x-auto">
          <div className="grid min-w-[320px] grid-cols-7 gap-1">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="p-2 text-center text-xs font-medium text-muted-foreground">{day}</div>
            ))}
            {days.map((date, index) => {
              if (!date) return <div key={index} className="p-2" />;
              const isToday = date.getTime() === today.getTime();
              const isFuture = date > today;
              const isMarked = toggled.has(keyFor(date));
              return (
                <button
                  key={index}
                  type="button"
                  disabled={isFuture}
                  onClick={() => handleDateClick(date)}
                  className={cn(
                    "relative h-10 rounded-md text-sm transition-colors",
                    isMarked ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                    isToday && !isMarked && "ring-1 ring-ring",
                    isFuture && "cursor-not-allowed opacity-40 hover:bg-transparent"
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2"><span className="size-3 rounded bg-primary" />Marked</div>
          <div className="flex items-center gap-2"><span className="size-3 rounded border border-ring" />Today</div>
          <div className="flex items-center gap-2"><span className="size-3 rounded bg-muted" />Not marked</div>
        </div>
      </CardContent>
    </Card>
  );
}