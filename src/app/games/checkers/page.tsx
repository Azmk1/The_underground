"use client";

import { useMemo, useState } from "react";
import {
  applyMove,
  countPieces,
  initialBoard,
  legalMoves,
  loserCheck,
  type CheckersBoard,
  type CheckersColor,
  type CheckersMove,
} from "@/lib/checkers";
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

type Phase = "setup" | "playing" | "over";

export default function CheckersPage() {
  const store = useUnderground();
  const [cyanId, setCyanId] = useState("");
  const [magentaId, setMagentaId] = useState("");
  const [phase, setPhase] = useState<Phase>("setup");
  const [board, setBoard] = useState<CheckersBoard>(initialBoard);
  const [turn, setTurn] = useState<CheckersColor>("m");
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [lockedPiece, setLockedPiece] = useState<[number, number] | null>(null);
  const [winner, setWinner] = useState<CheckersColor | null>(null);
  const [detail, setDetail] = useState("");

  const cyan = store.memberById(cyanId);
  const magenta = store.memberById(magentaId);

  const moves = useMemo(() => {
    if (phase !== "playing") return [];
    const all = legalMoves(board, turn);
    if (lockedPiece) {
      return all.filter((m) => m.from[0] === lockedPiece[0] && m.from[1] === lockedPiece[1] && m.captured);
    }
    return all;
  }, [board, turn, phase, lockedPiece]);

  const selectedMoves = useMemo(() => {
    if (!selected) return [];
    return moves.filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1]);
  }, [moves, selected]);

  const movablePieces = useMemo(() => {
    const set = new Set<string>();
    for (const m of moves) set.add(`${m.from[0]},${m.from[1]}`);
    return set;
  }, [moves]);

  const start = () => {
    setBoard(initialBoard());
    setTurn("m");
    setSelected(null);
    setLockedPiece(null);
    setWinner(null);
    setDetail("");
    setPhase("playing");
  };

  const finish = (w: CheckersColor, reason: string) => {
    setWinner(w);
    setDetail(reason);
    setPhase("over");
    if (cyan && magenta) {
      store.recordMatch({
        game: "checkers",
        participants: [magenta.id, cyan.id],
        winnerId: w === "c" ? cyan.id : magenta.id,
        detail: reason,
      });
    }
  };

  const onSquareClick = (r: number, c: number) => {
    if (phase !== "playing") return;

    const move = selectedMoves.find((m) => m.to[0] === r && m.to[1] === c);
    if (move) {
      executeMove(move);
      return;
    }

    if (board[r][c]?.color === turn && movablePieces.has(`${r},${c}`)) {
      setSelected(selected && selected[0] === r && selected[1] === c ? null : [r, c]);
    } else if (!lockedPiece) {
      setSelected(null);
    }
  };

  const executeMove = (move: CheckersMove) => {
    const result = applyMove(board, move);
    setBoard(result.board);

    if (result.continuesFrom) {
      setLockedPiece(result.continuesFrom);
      setSelected(result.continuesFrom);
      return;
    }

    setLockedPiece(null);
    setSelected(null);
    const nextTurn: CheckersColor = turn === "c" ? "m" : "c";
    const loserOf = loserCheck(result.board, nextTurn);
    if (loserOf) {
      finish(
        loserOf,
        countPieces(result.board, nextTurn) === 0 ? "all pieces captured" : "no moves left"
      );
    } else {
      setTurn(nextTurn);
    }
  };

  const turnMember = turn === "c" ? cyan : magenta;

  if (store.ready && store.members.length < 2) {
    return (
      <div className="space-y-6">
        <PageTitle title="Checkers" accent="need 2 members" />
        <EmptyRosterNotice />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Checkers" accent="jump the grid" />

      {phase === "setup" && (
        <Panel color="magenta" className="flex flex-wrap items-end gap-4">
          <PlayerSelect
            members={store.members}
            value={magentaId}
            onChange={setMagentaId}
            label="Magenta (moves first, bottom)"
            excludeId={cyanId}
          />
          <PlayerSelect
            members={store.members}
            value={cyanId}
            onChange={setCyanId}
            label="Cyan (top)"
            excludeId={magentaId}
          />
          <NeonButton color="magenta" onClick={start} disabled={!cyan || !magenta}>
            Start match
          </NeonButton>
        </Panel>
      )}

      {phase !== "setup" && cyan && magenta && (
        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
          <div>
            <div className="mb-3 flex items-center justify-between gap-4">
              <PlayerTag member={cyan} active={phase === "playing" && turn === "c"} />
              {phase === "playing" && (
                <NeonButton color="red" className="!px-2 !py-1 !text-[10px]" onClick={() => finish("m", "cyan resigned")}>
                  Resign
                </NeonButton>
              )}
            </div>

            <div
              className="inline-grid grid-cols-8 overflow-hidden rounded border-2 border-neon-magenta/50"
              style={{ boxShadow: "0 0 24px rgba(255,46,196,0.25)" }}
            >
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const dark = (r + c) % 2 === 1;
                  const isSelected = selected?.[0] === r && selected?.[1] === c;
                  const isTarget = selectedMoves.some((m) => m.to[0] === r && m.to[1] === c);
                  const canMove = phase === "playing" && movablePieces.has(`${r},${c}`);
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => onSquareClick(r, c)}
                      className={`relative flex h-12 w-12 items-center justify-center sm:h-16 sm:w-16 cursor-pointer
                        ${dark ? "bg-[#181035]" : "bg-[#0b0620]"}
                        ${isSelected ? "!bg-neon-green/25" : ""}`}
                    >
                      {cell ? (
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold sm:h-11 sm:w-11
                            ${cell.color === "c"
                              ? "border-neon-cyan bg-[#062b30] text-neon-cyan"
                              : "border-neon-magenta bg-[#320a26] text-neon-magenta"}
                            ${canMove && !isSelected ? "ring-2 ring-white/30" : ""}`}
                          style={{
                            boxShadow:
                              cell.color === "c"
                                ? "0 0 10px rgba(0,240,255,0.6)"
                                : "0 0 10px rgba(255,46,196,0.6)",
                          }}
                        >
                          {cell.king ? "♛" : ""}
                        </span>
                      ) : null}
                      {isTarget ? (
                        <span className="absolute h-3.5 w-3.5 rounded-full bg-neon-green/80" style={{ boxShadow: "0 0 8px rgba(57,255,136,0.9)" }} />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-4">
              <PlayerTag member={magenta} active={phase === "playing" && turn === "m"} />
              {phase === "playing" && (
                <NeonButton color="red" className="!px-2 !py-1 !text-[10px]" onClick={() => finish("c", "magenta resigned")}>
                  Resign
                </NeonButton>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <Panel color={phase === "over" ? "green" : "magenta"}>
              {phase === "over" && winner ? (
                <div className="text-center">
                  <div className="font-display text-lg uppercase tracking-widest neon-text-green">
                    {(winner === "c" ? cyan : magenta).handle} wins
                  </div>
                  <div className="mt-1 text-xs text-muted">{detail}</div>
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
                      {lockedPiece ? (
                        <span className="ml-2 text-neon-yellow">MUST KEEP JUMPING</span>
                      ) : moves.some((m) => m.captured) ? (
                        <span className="ml-2 text-neon-yellow">CAPTURE AVAILABLE — MANDATORY</span>
                      ) : null}
                    </>
                  ) : null}
                </div>
              )}
            </Panel>

            <Panel>
              <h3 className="mb-2 text-xs uppercase tracking-widest text-muted">Piece count</h3>
              <div className="flex gap-6 text-sm">
                <span className="neon-text-magenta">{magenta.handle}: {countPieces(board, "m")}</span>
                <span className="neon-text-cyan">{cyan.handle}: {countPieces(board, "c")}</span>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

function PlayerTag({ member, active }: { member: Member; active: boolean }) {
  return (
    <div className={`flex items-center gap-2 rounded border px-2 py-1 ${active ? "border-neon-green/60 pulse-glow" : "border-transparent"}`}>
      <MemberChip member={member} />
    </div>
  );
}
