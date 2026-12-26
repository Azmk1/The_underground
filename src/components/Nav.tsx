"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Lobby" },
  { href: "/roster", label: "Roster" },
  { href: "/games/chess", label: "Chess" },
  { href: "/games/checkers", label: "Checkers" },
  { href: "/games/tetris", label: "Tetris" },
  { href: "/games/dungeon", label: "Neon Dungeon" },
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-neon-magenta/30 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-baseline gap-2">
          <span
            className="glitch flicker font-display text-xl font-bold uppercase tracking-[0.3em] neon-text-magenta"
            data-text="UNDERGROUND"
          >
            UNDERGROUND
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          {LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded px-3 py-1.5 font-display text-xs uppercase tracking-widest transition-colors ${
                  active
                    ? "neon-text-cyan border border-neon-cyan/50"
                    : "text-muted hover:text-foreground hover:bg-surface-2"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
