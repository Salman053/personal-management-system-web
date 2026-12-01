"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, Settings, ChevronRight, Plus, StickyNote, Flag } from "lucide-react";
import { ThemeSwitcher } from "../system/theme-switcher";
import { NoteDialog } from "@/components/notes/note-dialog";
import { GoalDialog } from "@/components/goals/goal-dialog";
import { CommandPalette } from "@/components/system/command-palette";
import { NotificationCenter } from "@/components/system/notification-center";
import { KeyboardShortcutsDialog } from "@/components/system/keyboard-shortcuts-dialog";

function getPageLabel(pathname: string) {
  if (pathname === "/dashboard") return "Dashboard";
  const segments = pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1] || "Dashboard";
  if (last.length > 24 || /^[0-9a-f-]{20,}$/i.test(last)) {
    const parent = segments[segments.length - 2];
    return parent ? parent.replace(/-/g, " ") : "Details";
  }
  return last.replace(/-/g, " ");
}

export function Header() {
  const { user, userProfile, signOut } = useAuth();
  const pathname = usePathname();
  const [noteOpen, setNoteOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const pageLabel = getPageLabel(pathname);
  const displayName = userProfile?.displayName || user?.email?.split("@")[0] || "User";
  const initials =
    userProfile?.displayName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground md:hidden">
            <span className="font-medium text-foreground/80">Personal OS</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="truncate capitalize">{pageLabel}</span>
          </div>
          <p className="hidden text-sm font-medium capitalize text-foreground md:block">{pageLabel}</p>
          <p className="hidden text-xs text-muted-foreground md:block">Manage your work, habits, and finances in one place.</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <CommandPalette onNewNote={() => setNoteOpen(true)} onNewGoal={() => setGoalOpen(true)} />
          <NotificationCenter />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Quick add</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  setTimeout(() => setNoteOpen(true), 0);
                }}
              >
                <StickyNote className="mr-2 h-4 w-4" />Note
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setTimeout(() => setGoalOpen(true), 0);
                }}
              >
                <Flag className="mr-2 h-4 w-4" />Goal
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ThemeSwitcher />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 rounded-full px-1.5 pr-2 sm:pr-3">
                <Avatar className="h-7 w-7">
                  <AvatarImage src={user?.photoURL || ""} alt={displayName} />
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{displayName}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{displayName}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <NoteDialog open={noteOpen} onOpenChange={setNoteOpen} note={null} onSaved={() => {}} />
      <GoalDialog open={goalOpen} onOpenChange={setGoalOpen} goal={null} onSaved={() => {}} />
      <KeyboardShortcutsDialog />
    </header>
  );
}
