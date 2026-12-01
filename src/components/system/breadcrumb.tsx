"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function formatSegment(str: string) {
  if (/^[0-9a-f-]{20,}$/i.test(str)) return "Details";
  return str
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function Breadcrumb({ className }: { className?: string }) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length <= 1) return null;

  return (
    <nav aria-label="Breadcrumb" className={cn("mb-5 flex items-center gap-1 text-sm", className)}>
      {segments.map((seg, idx) => {
        const href = "/" + segments.slice(0, idx + 1).join("/");
        const isLast = idx === segments.length - 1;
        const label = formatSegment(seg);

        return (
          <div key={href} className="flex min-w-0 items-center gap-1">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70" />}
            {isLast ? (
              <span className="truncate font-medium text-foreground" aria-current="page">
                {label}
              </span>
            ) : (
              <Link
                href={href}
                className="truncate text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
