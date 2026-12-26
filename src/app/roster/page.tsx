"use client";

import { useState } from "react";
import { useUnderground } from "@/lib/store";
import { NEON_COLORS, type NeonColor } from "@/lib/types";
import {
  COLOR_BG,
  COLOR_TEXT,
  MemberAvatar,
  NeonButton,
  PageTitle,
  Panel,
} from "@/components/ui";

export default function RosterPage() {
  const store = useUnderground();
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [color, setColor] = useState<NeonColor>("cyan");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = handle.trim();
    if (!trimmed) return;
    store.addMember({ handle: trimmed, name: name.trim(), color });
    setHandle("");
    setName("");
  };

  return (
    <div className="space-y-8">
      <PageTitle title="The Roster" accent={`${store.members.length} jacked in`} />

      <Panel color="magenta">
        <h2 className="mb-3 font-display text-sm uppercase tracking-widest neon-text-magenta">
          Add a member
        </h2>
        <form onSubmit={submit} className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1 text-xs uppercase tracking-widest text-muted">
            Handle *
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="e.g. RAZOR"
              maxLength={16}
              className="w-40 rounded border border-neon-magenta/40 bg-surface-2 px-3 py-2 text-sm text-foreground outline-none focus:border-neon-magenta"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs uppercase tracking-widest text-muted">
            Real name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="optional"
              maxLength={40}
              className="w-48 rounded border border-neon-magenta/40 bg-surface-2 px-3 py-2 text-sm text-foreground outline-none focus:border-neon-magenta"
            />
          </label>
          <div className="flex flex-col gap-1 text-xs uppercase tracking-widest text-muted">
            Neon signature
            <div className="flex gap-2 py-1.5">
              {NEON_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={c}
                  className={`h-7 w-7 rounded-full ${COLOR_BG[c]} transition-transform cursor-pointer ${
                    color === c ? "scale-110 ring-2 ring-white/80" : "opacity-50 hover:opacity-90"
                  }`}
                />
              ))}
            </div>
          </div>
          <NeonButton type="submit" color="magenta" disabled={!handle.trim()}>
            Jack in
          </NeonButton>
        </form>
      </Panel>

      {store.ready && store.members.length === 0 ? (
        <p className="text-center text-muted py-8">
          The den is empty. Add your first member above<span className="blink-cursor" />
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {store.members.map((m) => {
            const chess = store.statsFor(m.id, "chess");
            const checkers = store.statsFor(m.id, "checkers");
            const dungeon = store.statsFor(m.id, "dungeon");
            const tetris = store.bestTetris(m.id);
            return (
              <Panel key={m.id} color={m.color}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MemberAvatar member={m} size={48} />
                    <div>
                      <div className={`font-display text-lg uppercase tracking-wider ${COLOR_TEXT[m.color]}`}>
                        {m.handle}
                      </div>
                      {m.name ? <div className="text-xs text-muted">{m.name}</div> : null}
                    </div>
                  </div>
                  {confirmDelete === m.id ? (
                    <div className="flex gap-2">
                      <NeonButton
                        color="red"
                        className="!px-2 !py-1 !text-[10px]"
                        onClick={() => {
                          store.removeMember(m.id);
                          setConfirmDelete(null);
                        }}
                      >
                        Confirm
                      </NeonButton>
                      <NeonButton
                        className="!px-2 !py-1 !text-[10px]"
                        onClick={() => setConfirmDelete(null)}
                      >
                        Keep
                      </NeonButton>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(m.id)}
                      className="text-xs uppercase tracking-widest text-muted hover:text-neon-red cursor-pointer"
                    >
                      Flatline
                    </button>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <StatBox label="Chess" value={`${chess.wins}W ${chess.losses}L ${chess.draws}D`} />
                  <StatBox label="Checkers" value={`${checkers.wins}W ${checkers.losses}L ${checkers.draws}D`} />
                  <StatBox label="Tetris" value={tetris ? tetris.score.toLocaleString() : "—"} />
                  <StatBox label="Dungeon runs" value={`${dungeon.wins + dungeon.losses + dungeon.draws}`} />
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-white/10 bg-surface-2/60 px-2 py-1.5">
      <div className="text-[10px] uppercase tracking-widest text-muted">{label}</div>
      <div className="font-display text-sm">{value}</div>
    </div>
  );
}
