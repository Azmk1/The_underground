"use client";

import { useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { useUnderground } from "@/lib/store";
import type { Member } from "@/lib/types";
import {
  COLOR_TEXT,
  EmptyRosterNotice,
  MemberChip,
  NeonButton,
  PageTitle,
  Panel,
  PlayerSelect,
} from "@/components/ui";

const PIECE_GLYPHS: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

type Phase = "setup" | "playing" | "over";

interface Result {
  winner: "w" | "b" | null;
  detail: string;
}

export default function ChessPage() {
  const store = useUnderground();
  const [whiteId, setWhiteId] = useState("");
  const [blackId, setBlackId] = useState("");
  const [phase, setPhase] = useState<Phase>("setup");
  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [moveLog, setMoveLog] = useState<string[]>([]);

  const white = store.memberById(whiteId);
  const black = store.memberById(blackId);
  const game = gameRef.current;

  const legalTargets = useMemo(() => {
    if (!selected || phase !== "playing") return new Set<string>();
    return new Set(
      game.moves({ square: selected, verbose: true }).map((m) => m.to as string)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, fen, phase]);

  const start = () => {
    gameRef.current = new Chess();
    setFen(gameRef.current.fen());
    setSelected(null);
    setResult(null);
    setMoveLog([]);
    setPhase("playing");
  };

  const finish = (winner: "w" | "b" | null, detail: string) => {
    setResult({ winner, detail });
    setPhase("over");
    if (white && black) {
      store.recordMatch({
        game: "chess",
        participants: [white.id, black.id],
        winnerId: winner === "w" ? white.id : winner === "b" ? black.id : null,
        detail,
      });
    }
  };

  const checkGameOver = (g: Chess) => {
    if (g.isCheckmate()) {
      // side to move is checkmated; winner is the other side
      finish(g.turn() === "w" ? "b" : "w", "checkmate");
    } else if (g.isStalemate()) {
      finish(null, "stalemate");
    } else if (g.isThreefoldRepetition()) {
      finish(null, "threefold repetition");
    } else if (g.isInsufficientMaterial()) {
      finish(null, "insufficient material");
    } else if (g.isDraw()) {
      finish(null, "draw");
    }
  };

  const onSquareClick = (square: Square) => {
    if (phase !== "playing") return;
    const piece = game.get(square);

    if (selected && legalTargets.has(square)) {
      const move = game.move({ from: selected, to: square, promotion: "q" });
      if (move) {
        setMoveLog((log) => [...log, move.san]);
        setFen(game.fen());
        setSelected(null);
        checkGameOver(game);
      }
      return;
    }

    if (piece && piece.color === game.turn()) {
      setSelected(square === selected ? null : square);
    } else {
      setSelected(null);
    }
  };

  const board = game.board();
  const turnMember = game.turn() === "w" ? white : black;

  if (store.ready && store.members.length < 2) {
    return (
      <div className="space-y-6">
        <PageTitle title="Chess" accent="need 2 members" />
        <EmptyRosterNotice />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Chess" accent="64 squares, zero mercy" />

      {phase === "setup" && (
        <Panel color="cyan" className="flex flex-wrap items-end gap-4">
          <PlayerSelect
            members={store.members}
            value={whiteId}
            onChange={setWhiteId}
            label="Neon side (white)"
            excludeId={blackId}
          />
          <PlayerSelect
            members={store.members}
            value={blackId}
            onChange={setBlackId}
            label="Shadow side (black)"
            excludeId={whiteId}
          />
          <NeonButton onClick={start} disabled={!white || !black}>
            Start match
          </NeonButton>
        </Panel>
      )}

      {phase !== "setup" && white && black && (
        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
          <div>
            <div className="mb-3 flex items-center justify-between gap-4">
              <PlayerTag member={black} label="shadow" active={phase === "playing" && game.turn() === "b"} />
              {phase === "playing" && (
                <NeonButton color="red" className="!px-2 !py-1 !text-[10px]" onClick={() => finish("w", "black resigned")}>
                  Resign
                </NeonButton>
              )}
            </div>

            <div className="inline-grid grid-cols-8 overflow-hidden rounded border-2 border-neon-cyan/50" style={{ boxShadow: "0 0 24px rgba(0,240,255,0.25)" }}>
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const square = `${FILES[c]}${8 - r}` as Square;
                  const dark = (r + c) % 2 === 1;
                  const isSelected = selected === square;
                  const isTarget = legalTargets.has(square);
                  const inCheck =
                    phase === "playing" &&
                    game.inCheck() &&
                    cell?.type === "k" &&
                    cell.color === game.turn();
                  return (
                    <button
                      key={square}
                      onClick={() => onSquareClick(square)}
                      className={`relative flex h-12 w-12 items-center justify-center text-3xl leading-none sm:h-16 sm:w-16 sm:text-4xl cursor-pointer
                        ${dark ? "bg-[#181035]" : "bg-[#2a1b52]"}
                        ${isSelected ? "!bg-neon-cyan/30" : ""}
                        ${inCheck ? "!bg-neon-red/40" : ""}`}
                    >
                      {cell ? (
                        <span
                          className={cell.color === "w" ? "text-[#e8fbff]" : "text-[#ff9adf]"}
                          style={{
                            textShadow:
                              cell.color === "w"
                                ? "0 0 8px rgba(0,240,255,0.9)"
                                : "0 0 8px rgba(255,46,196,0.9)",
                          }}
                        >
                          {PIECE_GLYPHS[cell.color + cell.type]}
                        </span>
                      ) : null}
                      {isTarget ? (
                        <span
                          className={`absolute rounded-full ${
                            cell ? "inset-1 border-2 border-neon-green/80" : "h-3 w-3 bg-neon-green/70"
                          }`}
                        />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-4">
              <PlayerTag member={white} label="neon" active={phase === "playing" && game.turn() === "w"} />
              {phase === "playing" && (
                <NeonButton color="red" className="!px-2 !py-1 !text-[10px]" onClick={() => finish("b", "white resigned")}>
                  Resign
                </NeonButton>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <Panel color={phase === "over" ? "green" : "cyan"}>
              {phase === "over" && result ? (
                <div className="text-center">
                  <div className="font-display text-lg uppercase tracking-widest neon-text-green">
                    {result.winner
                      ? `${(result.winner === "w" ? white : black).handle} wins`
                      : "Draw"}
                  </div>
                  <div className="mt-1 text-xs text-muted">{result.detail}</div>
                  <div className="mt-4 flex justify-center gap-3">
                    <NeonButton onClick={start}>Rematch</NeonButton>
                    <NeonButton color="magenta" onClick={() => setPhase("setup")}>
                      New players
                    </NeonButton>
                  </div>
                </div>
              ) : (
                <div className="text-center text-sm">
                  {turnMember ? (
                    <>
                      <span className={COLOR_TEXT[turnMember.color]}>{turnMember.handle}</span>
                      <span className="text-muted"> to move</span>
                      {game.inCheck() ? <span className="ml-2 text-neon-red">CHECK</span> : null}
                    </>
                  ) : null}
                </div>
              )}
            </Panel>

            <Panel>
              <h3 className="mb-2 text-xs uppercase tracking-widest text-muted">Move log</h3>
              {moveLog.length === 0 ? (
                <p className="text-xs text-muted">No moves yet.</p>
              ) : (
                <ol className="grid max-h-64 grid-cols-2 gap-x-6 overflow-y-auto text-sm sm:grid-cols-3">
                  {moveLog.map((san, i) => (
                    <li key={i} className="tabular-nums">
                      <span className="text-muted">{Math.floor(i / 2) + 1}{i % 2 === 0 ? "." : "…"}</span> {san}
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

function PlayerTag({ member, label, active }: { member: Member; label: string; active: boolean }) {
  return (
    <div className={`flex items-center gap-2 rounded border px-2 py-1 ${active ? "border-neon-green/60 pulse-glow" : "border-transparent"}`}>
      <MemberChip member={member} />
      <span className="text-[10px] uppercase tracking-widest text-muted">{label}</span>
    </div>
  );
}
