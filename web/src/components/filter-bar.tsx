import Link from "next/link";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Filters { q: string; state: string; tag: string; sort: string }

const SORTS = [
  { value: "", label: "Newest" },
  { value: "volume", label: "Most traded" },
  { value: "ending", label: "Ending soon" },
] as const;

const STATES = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "awaiting", label: "Awaiting" },
  { value: "resolved", label: "Resolved" },
] as const;

function href(f: Filters, patch: Partial<Filters>): string {
  const next = { ...f, ...patch };
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.state) p.set("state", next.state);
  if (next.tag) p.set("tag", next.tag);
  if (next.sort) p.set("sort", next.sort);
  const qs = p.toString();
  return qs ? `/?${qs}` : "/";
}

/** Pure server-rendered filters: a GET form + links, so it works instantly and without JS. */
export function FilterBar({ filters, tags }: { filters: Filters; tags: string[] }) {
  return (
    <div className="space-y-4">
      <form action="/" method="get" role="search" className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
        <input
          name="q" defaultValue={filters.q} type="search" placeholder="Search markets" aria-label="Search markets"
          className="h-12 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-sm placeholder:text-faint transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        {filters.state && <input type="hidden" name="state" value={filters.state} />}
        {filters.tag && <input type="hidden" name="tag" value={filters.tag} />}
        {filters.sort && <input type="hidden" name="sort" value={filters.sort} />}
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {STATES.map((s) => (
          <Chip key={s.value} active={filters.state === s.value} href={href(filters, { state: s.value })}>{s.label}</Chip>
        ))}
        {tags.length > 0 && <span className="mx-1 hidden h-5 w-px bg-line-strong sm:block" aria-hidden />}
        {tags.map((t) => (
          <Chip key={t} active={filters.tag === t} href={href(filters, { tag: filters.tag === t ? "" : t })}>#{t}</Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort markets">
        <span className="text-xs font-medium uppercase tracking-wider text-faint">Sort</span>
        {SORTS.map((s) => (
          <Chip key={s.value} active={filters.sort === s.value} href={href(filters, { sort: s.value })}>{s.label}</Chip>
        ))}
      </div>
    </div>
  );
}

function Chip({ active, href, children }: { active: boolean; href: string; children: ReactNode }) {
  return (
    <Link href={href} scroll={false} aria-pressed={active}
      className={cn("inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-sm capitalize transition sm:min-h-0", active ? "border-accent bg-accent/10 text-accent" : "border-line text-subtle hover:border-line-strong hover:text-ink")}>
      {children}
    </Link>
  );
}
