"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BarChart3,
  BookOpen,
  BookUser,
  Box,
  CalendarCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Flag,
  FolderOpen,
  Gift,
  LayoutDashboard,
  Menu,
  Settings,
  StickyNote,
  Target,
  Users,
  Wrench,
  X,
  FileStack,
} from "lucide-react";

const navigation = [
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
];

function isNavActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="space-y-1" aria-label="Main navigation">
      {navigation.map((item) => {
        const active = isNavActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.name : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
              collapsed && "justify-center px-2"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
              )}
            />
            {!collapsed && <span className="truncate">{item.name}</span>}
            {collapsed && <span className="sr-only">{item.name}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-r border-sidebar-border bg-sidebar md:flex md:flex-col",
          "transition-[width] duration-200 ease-out",
          collapsed ? "w-[4.5rem]" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
            collapsed ? "justify-center px-2" : "justify-between"
          )}
        >
          <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
                  Personal OS
                </p>
                <p className="truncate text-[11px] text-muted-foreground">Management system</p>
              </div>
            )}
          </Link>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 text-muted-foreground"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-sidebar-border px-2 py-2">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        <ScrollArea className="flex-1 px-3 py-4">
          <NavLinks />
        </ScrollArea>

        <div className={cn("border-t border-sidebar-border p-3", collapsed && "px-2")}>
          <Link
            href="/dashboard/settings"
            title={collapsed ? "Settings" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isNavActive(pathname, "/dashboard/settings") && "bg-primary/10 text-primary",
              collapsed && "justify-center px-2"
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Settings</span>}
            {collapsed && <span className="sr-only">Settings</span>}
          </Link>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-200 ease-out md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Mobile navigation"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <Link href="/dashboard" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-sidebar-foreground">Personal OS</p>
              <p className="text-[11px] text-muted-foreground">Management system</p>
            </div>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 px-3 py-4">
          <NavLinks onNavigate={() => setMobileOpen(false)} />
        </ScrollArea>

        <div className="border-t border-sidebar-border p-3">
          <Link
            href="/dashboard/settings"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              isNavActive(pathname, "/dashboard/settings") && "bg-primary/10 text-primary"
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </Link>
        </div>
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85 md:hidden"
        aria-label="Mobile bottom navigation"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid h-16 grid-cols-5 items-center px-2">
          {[
            { name: "Home", href: "/dashboard", icon: LayoutDashboard },
            { name: "Today", href: "/dashboard/today", icon: CalendarCheck },
            { name: "Tasks", href: "/dashboard/daily-tasks", icon: CheckSquare },
            { name: "Finance", href: "/dashboard/finances", icon: DollarSign },
          ].map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-primary")} />
                <span>{item.name}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors",
              mobileOpen ? "text-primary" : "text-muted-foreground"
            )}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
