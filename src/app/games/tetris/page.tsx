"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  COLS,
  ROWS,
  TET_COLORS,
  dropInterval,
  ghostY,
  hardDrop,
  move,
  newGame,
  pieceCells,
  rotate,
  softDrop,
  tick,
  type TetrisState,
} from "@/lib/tetris";
import { useUnderground } from "@/lib/store";
import {
  EmptyRosterNotice,
  MemberChip,
  NeonButton,
  PageTitle,
  Panel,
  PlayerSelect,
} from "@/components/ui";

type Phase = "setup" | "playing" | "over";

export default function TetrisPage() {
  const store = useUnderground();
  const [playerId, setPlayerId] = useState("");
  const [phase, setPhase] = useState<Phase>("setup");
  const [game, setGame] = useState<TetrisState>(() => newGame());
  const [paused, setPaused] = useState(false);
  const recorded = useRef(false);

  const player = store.memberById(playerId);

  const start = () => {
    setGame(newGame());
    setPaused(false);
    recorded.current = false;
    setPhase("playing");
  };

  // Gravity loop
  useEffect(() => {
    if (phase !== "playing" || paused || game.over) return;
    const id = setInterval(() => setGame((g) => tick(g)), dropInterval(game.level));
    return () => clearInterval(id);
  }, [phase, paused, game.over, game.level]);

  // Keyboard controls
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "p" || e.key === "P") {
        setPaused((p) => !p);
        return;
      }
      if (paused) return;
      switch (e.key) {
        case "ArrowLeft":
          setGame((g) => move(g, -1));
          break;
        case "ArrowRight":
          setGame((g) => move(g, 1));
          break;
        case "ArrowDown":
          setGame((g) => softDrop(g));
          break;
        case "ArrowUp":
        case "x":
        case "X":
          setGame((g) => rotate(g, 1));
          break;
        case "z":
        case "Z":
          setGame((g) => rotate(g, -1));
          break;
        case " ":
          setGame((g) => hardDrop(g));
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, paused]);

  // Record score on game over
  useEffect(() => {
    if (!game.over || phase !== "playing" || recorded.current || !player) return;
    recorded.current = true;
    store.addTetrisScore({
      memberId: player.id,
      score: game.score,
      lines: game.lines,
      level: game.level,
    });
    store.recordMatch({
      game: "tetris",
      participants: [player.id],
      winnerId: player.id,
      detail: `score ${game.score.toLocaleString()}`,
    });
    setPhase("over");
  }, [game.over, phase, player, game.score, game.lines, game.level, store]);

  // Render grid with active piece + ghost overlaid
  const cells = useMemo(() => {
    const out: (string | null)[][] = game.grid.map((row) =>
      row.map((cell) => (cell ? TET_COLORS[cell] : null))
    );
    if (game.active && !game.over) {
      const gy = ghostY(game);
      for (const [cx, cy] of pieceCells(game.active.type, game.active.rot)) {
        const gx = game.active.x + cx;
        const gyy = gy + cy;
        if (gyy >= 0 && gyy < ROWS && gx >= 0 && gx < COLS && !out[gyy][gx]) {
          out[gyy][gx] = "ghost";
        }
      }
      for (const [cx, cy] of pieceCells(game.active.type, game.active.rot)) {
        const x = game.active.x + cx;
        const y = game.active.y + cy;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          out[y][x] = TET_COLORS[game.active.type];
        }
      }
    }
    return out;
  }, [game]);

  const topScores = useMemo(() => {
    return [...store.tetrisScores]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [store.tetrisScores]);

  if (store.ready && store.members.length === 0) {
    return (
      <div className="space-y-6">
        <PageTitle title="Tetris" accent="arcade cabinet" />
        <EmptyRosterNotice />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Tetris" accent="the blocks never stop" />

      {phase === "setup" && (
        <Panel color="yellow" className="flex flex-wrap items-end gap-4">
          <PlayerSelect
            members={store.members}
            value={playerId}
            onChange={setPlayerId}
            label="Who's on the cabinet?"
          />
          <NeonButton color="yellow" onClick={start} disabled={!player}>
            Insert coin
          </NeonButton>
        </Panel>
      )}

      {phase !== "setup" && player && (
        <div className="flex flex-wrap gap-6">
          <div className="relative">
            <div
              className="grid gap-px rounded border-2 border-neon-yellow/50 bg-black/70 p-1"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1.4rem)`,
                boxShadow: "0 0 24px rgba(248,231,28,0.2)",
              }}
            >
              {cells.flatMap((row, y) =>
                row.map((color, x) => (
                  <div
                    key={`${y}-${x}`}
                    className="h-[1.4rem] w-[1.4rem] rounded-[2px]"
                    style={
                      color === "ghost"
                        ? { border: "1px dashed rgba(255,255,255,0.25)" }
                        : color
                          ? {
                              backgroundColor: color,
                              boxShadow: `0 0 6px ${color}88, inset 0 0 4px rgba(255,255,255,0.35)`,
                            }
                          : { backgroundColor: "rgba(255,255,255,0.03)" }
                    }
                  />
                ))
              )}
            </div>
            {(paused || phase === "over") && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded bg-black/75">
                <span className="font-display text-xl uppercase tracking-widest neon-text-yellow">
                  {phase === "over" ? "Game over" : "Paused"}
                </span>
                {phase === "over" && (
                  <span className="text-sm text-muted">
                    {player.handle} — {game.score.toLocaleString()} pts
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex min-w-52 flex-col gap-4">
            <Panel color="yellow">
              <div className="mb-2 flex items-center gap-2">
                <MemberChip member={player} />
              </div>
              <dl className="space-y-1 text-sm">
                <Row label="Score" value={game.score.toLocaleString()} />
                <Row label="Lines" value={String(game.lines)} />
                <Row label="Level" value={String(game.level)} />
              </dl>
            </Panel>

            <Panel>
              <h3 className="mb-2 text-xs uppercase tracking-widest text-muted">Next up</h3>
              <div className="flex gap-3">
                {game.queue.slice(0, 3).map((t, i) => (
                  <MiniPiece key={i} type={t} />
                ))}
              </div>
            </Panel>

            <Panel>
              <h3 className="mb-2 text-xs uppercase tracking-widest text-muted">Controls</h3>
              <ul className="space-y-0.5 text-xs text-muted">
                <li>← → move · ↓ soft drop</li>
                <li>↑ / X rotate · Z counter-rotate</li>
                <li>Space hard drop · P pause</li>
              </ul>
            </Panel>

            <div className="flex gap-2">
              {phase === "over" ? (
                <>
                  <NeonButton color="yellow" onClick={start}>Play again</NeonButton>
                  <NeonButton color="magenta" onClick={() => setPhase("setup")}>
                    Swap player
                  </NeonButton>
                </>
              ) : (
                <NeonButton color="yellow" onClick={() => setPaused((p) => !p)}>
                  {paused ? "Resume" : "Pause"}
                </NeonButton>
              )}
            </div>
          </div>

          <Panel color="green" className="min-w-56 self-start">
            <h3 className="mb-2 font-display text-xs uppercase tracking-widest neon-text-green">
              High scores
            </h3>
            {topScores.length === 0 ? (
              <p className="text-xs text-muted">No scores yet.</p>
            ) : (
              <ol className="space-y-1 text-sm">
                {topScores.map((s, i) => {
                  const m = store.memberById(s.memberId);
                  return (
                    <li key={`${s.memberId}-${s.at}`} className="flex justify-between gap-4">
                      <span className="text-muted">{i + 1}. {m?.handle ?? "???"}</span>
                      <span className="tabular-nums">{s.score.toLocaleString()}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-display tabular-nums">{value}</dd>
    </div>
  );
}

function MiniPiece({ type }: { type: import("@/lib/tetris").TetKey }) {
  const cells = pieceCells(type, 0);
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const norm = cells.map(([x, y]) => [x - minX, y - minY]);
  const w = Math.max(...norm.map(([x]) => x)) + 1;
  const h = Math.max(...norm.map(([, y]) => y)) + 1;
  return (
    <div
      className="grid gap-px"
      style={{ gridTemplateColumns: `repeat(${w}, 0.6rem)`, gridTemplateRows: `repeat(${h}, 0.6rem)` }}
    >
      {Array.from({ length: w * h }, (_, i) => {
        const x = i % w;
        const y = Math.floor(i / w);
        const filled = norm.some(([nx, ny]) => nx === x && ny === y);
        return (
          <div
            key={i}
            className="h-[0.6rem] w-[0.6rem] rounded-[1px]"
            style={filled ? { backgroundColor: TET_COLORS[type], boxShadow: `0 0 4px ${TET_COLORS[type]}88` } : undefined}
          />
        );
      })}
    </div>
  );
}
