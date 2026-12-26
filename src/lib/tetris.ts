export const COLS = 10;
export const ROWS = 20;

export type TetKey = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

export const TET_COLORS: Record<TetKey, string> = {
  I: "#00f0ff",
  O: "#f8e71c",
  T: "#ff2ec4",
  S: "#39ff88",
  Z: "#ff3b5c",
  J: "#4d7cff",
  L: "#ff9f1c",
};

const BASE_SHAPES: Record<TetKey, [number, number][]> = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  T: [[0, 1], [1, 1], [2, 1], [1, 0]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};

function boxSize(type: TetKey): number {
  return type === "I" || type === "O" ? 4 : 3;
}

/** Piece cells for a given rotation (0-3), relative to the piece origin. */
export function pieceCells(type: TetKey, rot: number): [number, number][] {
  const size = boxSize(type);
  let cells = BASE_SHAPES[type];
  for (let i = 0; i < ((rot % 4) + 4) % 4; i++) {
    cells = cells.map(([x, y]) => [size - 1 - y, x]);
  }
  return cells;
}

export interface ActivePiece {
  type: TetKey;
  rot: number;
  x: number;
  y: number;
}

export type Grid = (TetKey | null)[][];

export interface TetrisState {
  grid: Grid;
  active: ActivePiece | null;
  queue: TetKey[];
  score: number;
  lines: number;
  level: number;
  over: boolean;
}

export function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array<TetKey | null>(COLS).fill(null));
}

function shuffledBag(): TetKey[] {
  const bag: TetKey[] = ["I", "O", "T", "S", "Z", "J", "L"];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function refillQueue(queue: TetKey[]): TetKey[] {
  return queue.length < 4 ? [...queue, ...shuffledBag()] : queue;
}

export function collides(grid: Grid, piece: ActivePiece): boolean {
  for (const [cx, cy] of pieceCells(piece.type, piece.rot)) {
    const x = piece.x + cx;
    const y = piece.y + cy;
    if (x < 0 || x >= COLS || y >= ROWS) return true;
    if (y >= 0 && grid[y][x]) return true;
  }
  return false;
}

function spawn(state: TetrisState): TetrisState {
  const queue = refillQueue(state.queue);
  const type = queue[0];
  const piece: ActivePiece = { type, rot: 0, x: type === "O" ? 3 : 3, y: -1 };
  if (collides(state.grid, piece)) {
    return { ...state, queue: queue.slice(1), active: null, over: true };
  }
  return { ...state, queue: queue.slice(1), active: piece };
}

export function newGame(): TetrisState {
  return spawn({
    grid: emptyGrid(),
    active: null,
    queue: refillQueue([]),
    score: 0,
    lines: 0,
    level: 1,
    over: false,
  });
}

const LINE_SCORES = [0, 100, 300, 500, 800];

function lockPiece(state: TetrisState): TetrisState {
  const piece = state.active;
  if (!piece) return state;
  const grid = state.grid.map((row) => row.slice());
  for (const [cx, cy] of pieceCells(piece.type, piece.rot)) {
    const x = piece.x + cx;
    const y = piece.y + cy;
    if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = piece.type;
  }
  const remaining = grid.filter((row) => row.some((cell) => !cell));
  const cleared = ROWS - remaining.length;
  while (remaining.length < ROWS) remaining.unshift(Array<TetKey | null>(COLS).fill(null));

  const lines = state.lines + cleared;
  const level = Math.floor(lines / 10) + 1;
  const score = state.score + LINE_SCORES[cleared] * state.level;

  return spawn({ ...state, grid: remaining, active: null, score, lines, level });
}

export function move(state: TetrisState, dx: number): TetrisState {
  if (!state.active || state.over) return state;
  const moved = { ...state.active, x: state.active.x + dx };
  return collides(state.grid, moved) ? state : { ...state, active: moved };
}

export function rotate(state: TetrisState, dir: 1 | -1): TetrisState {
  if (!state.active || state.over) return state;
  const rotated = { ...state.active, rot: (state.active.rot + dir + 4) % 4 };
  for (const kick of [0, -1, 1, -2, 2]) {
    const candidate = { ...rotated, x: rotated.x + kick };
    if (!collides(state.grid, candidate)) return { ...state, active: candidate };
  }
  return state;
}

/** One gravity step; locks the piece when it can't fall further. */
export function tick(state: TetrisState): TetrisState {
  if (!state.active || state.over) return state;
  const dropped = { ...state.active, y: state.active.y + 1 };
  if (collides(state.grid, dropped)) return lockPiece(state);
  return { ...state, active: dropped };
}

export function softDrop(state: TetrisState): TetrisState {
  if (!state.active || state.over) return state;
  const dropped = { ...state.active, y: state.active.y + 1 };
  if (collides(state.grid, dropped)) return lockPiece(state);
  return { ...state, active: dropped, score: state.score + 1 };
}

export function hardDrop(state: TetrisState): TetrisState {
  if (!state.active || state.over) return state;
  let piece = state.active;
  let dist = 0;
  while (!collides(state.grid, { ...piece, y: piece.y + 1 })) {
    piece = { ...piece, y: piece.y + 1 };
    dist++;
  }
  return lockPiece({ ...state, active: piece, score: state.score + dist * 2 });
}

export function ghostY(state: TetrisState): number {
  if (!state.active) return 0;
  let piece = state.active;
  while (!collides(state.grid, { ...piece, y: piece.y + 1 })) {
    piece = { ...piece, y: piece.y + 1 };
  }
  return piece.y;
}

export function dropInterval(level: number): number {
  return Math.max(80, 800 - (level - 1) * 70);
}
