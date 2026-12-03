"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Markets" },
  { href: "/create", label: "Create" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/how-it-works", label: "How it works" },
] as const;

/** Desktop nav with an active-page indicator. */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
      {NAV.map((n) => {
        const active = n.href === "/" ? pathname === "/" || pathname.startsWith("/markets") : pathname.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
            className={cn("relative rounded-lg px-3 py-2 text-sm transition", active ? "text-ink" : "text-subtle hover:bg-elevated hover:text-ink")}>
            {n.label}
            {active && <span aria-hidden className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-gradient-to-r from-accent to-yes" />}
          </Link>
        );
      })}
    </nav>
  );
}
