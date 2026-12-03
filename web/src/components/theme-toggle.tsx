"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";
const KEY = "clarity:theme";

function effective(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** Light/dark switch. Defaults to the system setting until the visitor picks one; the choice is remembered. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => { setTheme(effective()); }, []);

  function toggle() {
    const next: Theme = (theme ?? effective()) === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch { /* private mode: still applies for this visit */ }
    setTheme(next);
  }

  return (
    <button type="button" onClick={toggle} aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
      className="grid size-11 place-items-center rounded-xl border border-line text-subtle transition hover:border-line-strong hover:text-ink active:scale-95 sm:size-9">
      {theme === "light" ? <Moon className="size-4" aria-hidden /> : <Sun className="size-4" aria-hidden />}
    </button>
  );
}
