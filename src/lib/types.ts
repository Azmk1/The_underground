export type NeonColor = "cyan" | "magenta" | "yellow" | "green" | "red";

export interface Member {
  id: string;
  handle: string;
  name: string;
  color: NeonColor;
  createdAt: number;
}

export type GameId = "chess" | "checkers" | "tetris" | "dungeon";

export interface MatchRecord {
  id: string;
  game: GameId;
  playedAt: number;
  /** Member ids involved, in seat order. */
  participants: string[];
  /** null means a draw (for two-player games). */
  winnerId: string | null;
  /** Free-form detail, e.g. "checkmate", "score 12,400". */
  detail?: string;
}

export interface TetrisScore {
  memberId: string;
  score: number;
  lines: number;
  level: number;
  at: number;
}

export interface CharacterStats {
  body: number;
  reflex: number;
  tech: number;
  cool: number;
}

export interface CharacterSheet {
  memberId: string;
  handle: string;
  archetype: string;
  stats: CharacterStats;
  hp: number;
  maxHp: number;
}

export type DungeonRole = "dm" | "party" | "roll";

export interface DungeonMessage {
  role: DungeonRole;
  content: string;
  at: number;
}

export interface Campaign {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  party: CharacterSheet[];
  messages: DungeonMessage[];
}

export const NEON_COLORS: NeonColor[] = ["cyan", "magenta", "yellow", "green", "red"];

export const GAME_LABELS: Record<GameId, string> = {
  chess: "Chess",
  checkers: "Checkers",
  tetris: "Tetris",
  dungeon: "Neon Dungeon",
};
