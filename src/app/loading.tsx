"use client";

import { LayoutDashboard } from "lucide-react";

export default function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative flex size-14 items-center justify-center rounded-xl border border-border bg-card shadow-sm">
          <LayoutDashboard className="h-6 w-6 text-primary" />
          <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-background bg-primary animate-pulse" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">Loading your workspace</p>
          <p className="text-sm text-muted-foreground">Checking your session.</p>
        </div>
      </div>
    </div>
  );
}
