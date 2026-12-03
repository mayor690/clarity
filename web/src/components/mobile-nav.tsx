"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutGrid, PlusCircle, Briefcase, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Markets", Icon: LayoutGrid },
  { href: "/create", label: "Create", Icon: PlusCircle },
  { href: "/leaderboard", label: "Ranks", Icon: Trophy },
  { href: "/portfolio", label: "Portfolio", Icon: Briefcase },
  { href: "/how-it-works", label: "Guide", Icon: BookOpen },
] as const;

/** Thumb-reachable bottom tab bar, mobile only. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" || pathname.startsWith("/markets") : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition", active ? "text-accent" : "text-faint hover:text-ink")}>
                <Icon className="size-5" aria-hidden />{label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
