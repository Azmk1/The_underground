"use client";

import Link from "next/link";
import { useUnderground } from "@/lib/store";
import { GAME_LABELS, type NeonColor } from "@/lib/types";
import { COLOR_TEXT, MemberChip, PageTitle, Panel } from "@/components/ui";

const GAME_TILES: {
  href: string;
  title: string;
  tagline: string;
  color: NeonColor;
  glyph: string;
}[] = [
  {
    href: "/games/chess",
    title: "Chess",
    tagline: "64 squares. Zero mercy.",
    color: "cyan",
    glyph: "♞",
  },
  {
    href: "/games/checkers",
    title: "Checkers",
    tagline: "Jump the grid. Crown your king.",
    color: "magenta",
    glyph: "◉",
  },
  {
    href: "/games/tetris",
    title: "Tetris",
    tagline: "The blocks never stop falling.",
    color: "yellow",
    glyph: "▚",
  },
  {
    href: "/games/dungeon",
    title: "Neon Dungeon",
    tagline: "An AI runs the city. Survive it.",
    color: "green",
    glyph: "⌬",
  },
];

export default function Lobby() {
  const store = useUnderground();

  const leaderboard = store.members
    .map((m) => {
      const chess = store.statsFor(m.id, "chess");
      const checkers = store.statsFor(m.id, "checkers");
      return { member: m, wins: chess.wins + checkers.wins, tetris: store.bestTetris(m.id)?.score ?? 0 };
    })
    .sort((a, b) => b.wins - a.wins || b.tetris - a.tetris)
    .slice(0, 5);

  const recent = store.matches.slice(0, 8);

  return (
    <div className="space-y-10">
      <div className="pt-4 text-center">
        <PageTitle title="The Underground" />
        <p className="text-sm uppercase tracking-[0.25em] text-muted">
          {`neon-lit game den // ${store.members.length} member${store.members.length === 1 ? "" : "s"} jacked in`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {GAME_TILES.map((tile) => (
          <Link key={tile.href} href={tile.href} className="group">
            <Panel
              color={tile.color}
              className="h-full text-center transition-transform group-hover:scale-[1.03] group-hover:pulse-glow"
            >
              <div className={`text-5xl leading-none ${COLOR_TEXT[tile.color]}`}>{tile.glyph}</div>
              <div className={`mt-3 font-display text-lg uppercase tracking-widest ${COLOR_TEXT[tile.color]}`}>
                {tile.title}
              </div>
              <div className="mt-1 text-xs text-muted">{tile.tagline}</div>
            </Panel>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel color="cyan">
          <h2 className="mb-3 font-display text-sm uppercase tracking-widest neon-text-cyan">
            Street cred — top members
          </h2>
          {leaderboard.length === 0 ? (
            <p className="text-sm text-muted">
              Nobody here yet. <Link href="/roster" className="neon-text-magenta underline">Add members</Link> to
              start tracking wins.
            </p>
          ) : (
            <ol className="space-y-2">
              {leaderboard.map((row, i) => (
                <li key={row.member.id} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-3">
                    <span className="w-5 font-display text-muted">{i + 1}.</span>
                    <MemberChip member={row.member} />
                  </span>
                  <span className="text-xs text-muted">
                    {row.wins} win{row.wins === 1 ? "" : "s"}
                    {row.tetris > 0 ? ` · tetris ${row.tetris.toLocaleString()}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel color="magenta">
          <h2 className="mb-3 font-display text-sm uppercase tracking-widest neon-text-magenta">
            Recent action
          </h2>
          {recent.length === 0 ? (
            <p className="text-sm text-muted">No matches on record. Get playing.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {recent.map((match) => {
                const winner = match.winnerId ? store.memberById(match.winnerId) : undefined;
                const names = match.participants
                  .map((id) => store.memberById(id)?.handle ?? "???")
                  .join(" vs ");
                return (
                  <li key={match.id} className="flex items-baseline justify-between gap-2">
                    <span>
                      <span className="text-muted">[{GAME_LABELS[match.game]}]</span> {names}
                      {winner && match.participants.length > 1 ? (
                        <>
                          {" — "}
                          <span className={COLOR_TEXT[winner.color]}>{winner.handle} wins</span>
                        </>
                      ) : match.winnerId === null && match.participants.length > 1 && match.game !== "dungeon" ? (
                        <span className="text-muted"> — draw</span>
                      ) : null}
                      {match.detail ? <span className="text-muted"> ({match.detail})</span> : null}
                    </span>
                    <span className="shrink-0 text-[10px] text-muted">
                      {new Date(match.playedAt).toLocaleDateString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
