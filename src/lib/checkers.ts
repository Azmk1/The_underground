/**
 * American checkers (draughts) engine.
 * "c" (cyan) starts at the top and moves down; "m" (magenta) starts at the
 * bottom and moves up. Captures are mandatory, multi-jumps continue with the
 * same piece, and crowning ends the move.
 */

export type CheckersColor = "c" | "m";

export interface CheckersPiece {
  color: CheckersColor;
  king: boolean;
}

export type CheckersBoard = (CheckersPiece | null)[][];

export interface CheckersMove {
  from: [number, number];
  to: [number, number];
  /** Square of the captured piece, if this move is a jump. */
  captured?: [number, number];
}

export function initialBoard(): CheckersBoard {
  const board: CheckersBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) board[r][c] = { color: "c", king: false };
    }
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) board[r][c] = { color: "m", king: false };
    }
  }
  return board;
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function directions(piece: CheckersPiece): [number, number][] {
  if (piece.king) {
    return [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
  }
  // cyan moves down the board (+1), magenta moves up (-1)
  const dr = piece.color === "c" ? 1 : -1;
  return [
    [dr, -1],
    [dr, 1],
  ];
}

export function jumpsForPiece(board: CheckersBoard, r: number, c: number): CheckersMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: CheckersMove[] = [];
  for (const [dr, dc] of directions(piece)) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + dr * 2;
    const tc = c + dc * 2;
    if (!inBounds(tr, tc)) continue;
    const mid = board[mr][mc];
    if (mid && mid.color !== piece.color && !board[tr][tc]) {
      moves.push({ from: [r, c], to: [tr, tc], captured: [mr, mc] });
    }
  }
  return moves;
}

export function stepsForPiece(board: CheckersBoard, r: number, c: number): CheckersMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: CheckersMove[] = [];
  for (const [dr, dc] of directions(piece)) {
    const tr = r + dr;
    const tc = c + dc;
    if (inBounds(tr, tc) && !board[tr][tc]) {
      moves.push({ from: [r, c], to: [tr, tc] });
    }
  }
  return moves;
}

export function hasAnyJump(board: CheckersBoard, color: CheckersColor): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color && jumpsForPiece(board, r, c).length > 0) return true;
    }
  }
  return false;
}

/** All legal moves for a color, enforcing mandatory captures. */
export function legalMoves(board: CheckersBoard, color: CheckersColor): CheckersMove[] {
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color !== color) continue;
      jumps.push(...jumpsForPiece(board, r, c));
      if (jumps.length === 0) steps.push(...stepsForPiece(board, r, c));
    }
  }
  return jumps.length > 0 ? jumps : steps;
}

export interface ApplyResult {
  board: CheckersBoard;
  /** True if the same piece must continue jumping (turn does not pass). */
  continuesFrom: [number, number] | null;
  promoted: boolean;
}

export function applyMove(board: CheckersBoard, move: CheckersMove): ApplyResult {
  const next = board.map((row) => row.slice());
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const piece = { ...next[fr][fc]! };
  next[fr][fc] = null;

  let promoted = false;
  const backRank = piece.color === "c" ? 7 : 0;
  if (!piece.king && tr === backRank) {
    piece.king = true;
    promoted = true;
  }
  next[tr][tc] = piece;

  if (move.captured) {
    const [cr, cc] = move.captured;
    next[cr][cc] = null;
    // Crowning ends the move; otherwise the same piece must keep jumping if it can.
    if (!promoted && jumpsForPiece(next, tr, tc).length > 0) {
      return { board: next, continuesFrom: [tr, tc], promoted };
    }
  }
  return { board: next, continuesFrom: null, promoted };
}

export function countPieces(board: CheckersBoard, color: CheckersColor): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (cell?.color === color) n++;
  return n;
}

/** Returns the winner if the given color (to move) has lost, else null. */
export function loserCheck(board: CheckersBoard, toMove: CheckersColor): CheckersColor | null {
  if (countPieces(board, toMove) === 0 || legalMoves(board, toMove).length === 0) {
    return toMove === "c" ? "m" : "c";
  }
  return null;
}
