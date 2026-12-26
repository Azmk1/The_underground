"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Campaign, GameId, MatchRecord, Member, TetrisScore } from "./types";

const STORAGE_KEY = "underground.v1";

interface PersistedState {
  members: Member[];
  matches: MatchRecord[];
  tetrisScores: TetrisScore[];
  campaigns: Campaign[];
}

const EMPTY_STATE: PersistedState = {
  members: [],
  matches: [],
  tetrisScores: [],
  campaigns: [],
};

export interface MemberGameStats {
  wins: number;
  losses: number;
  draws: number;
}

interface UndergroundStore extends PersistedState {
  ready: boolean;
  addMember: (member: Omit<Member, "id" | "createdAt">) => Member;
  updateMember: (id: string, patch: Partial<Omit<Member, "id" | "createdAt">>) => void;
  removeMember: (id: string) => void;
  recordMatch: (match: Omit<MatchRecord, "id" | "playedAt">) => void;
  addTetrisScore: (score: Omit<TetrisScore, "at">) => void;
  saveCampaign: (campaign: Campaign) => void;
  deleteCampaign: (id: string) => void;
  memberById: (id: string) => Member | undefined;
  statsFor: (memberId: string, game: GameId) => MemberGameStats;
  bestTetris: (memberId: string) => TetrisScore | undefined;
}

const StoreContext = createContext<UndergroundStore | null>(null);

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      members: parsed.members ?? [],
      matches: parsed.matches ?? [],
      tetrisScores: parsed.tetrisScores ?? [],
      campaigns: parsed.campaigns ?? [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function UndergroundProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(loadState());
    setReady(true);
  }, []);

  // Only persist after the initial load has been applied; `ready` is read from
  // the render closure, so the very first effect pass never overwrites storage.
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable; keep running in-memory
    }
  }, [state, ready]);

  const addMember = useCallback((member: Omit<Member, "id" | "createdAt">) => {
    const full: Member = { ...member, id: newId(), createdAt: Date.now() };
    setState((s) => ({ ...s, members: [...s.members, full] }));
    return full;
  }, []);

  const updateMember = useCallback(
    (id: string, patch: Partial<Omit<Member, "id" | "createdAt">>) => {
      setState((s) => ({
        ...s,
        members: s.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    []
  );

  const removeMember = useCallback((id: string) => {
    setState((s) => ({ ...s, members: s.members.filter((m) => m.id !== id) }));
  }, []);

  const recordMatch = useCallback((match: Omit<MatchRecord, "id" | "playedAt">) => {
    const full: MatchRecord = { ...match, id: newId(), playedAt: Date.now() };
    setState((s) => ({ ...s, matches: [full, ...s.matches].slice(0, 500) }));
  }, []);

  const addTetrisScore = useCallback((score: Omit<TetrisScore, "at">) => {
    const full: TetrisScore = { ...score, at: Date.now() };
    setState((s) => ({ ...s, tetrisScores: [full, ...s.tetrisScores].slice(0, 500) }));
  }, []);

  const saveCampaign = useCallback((campaign: Campaign) => {
    setState((s) => {
      const exists = s.campaigns.some((c) => c.id === campaign.id);
      return {
        ...s,
        campaigns: exists
          ? s.campaigns.map((c) => (c.id === campaign.id ? campaign : c))
          : [campaign, ...s.campaigns],
      };
    });
  }, []);

  const deleteCampaign = useCallback((id: string) => {
    setState((s) => ({ ...s, campaigns: s.campaigns.filter((c) => c.id !== id) }));
  }, []);

  const memberById = useCallback(
    (id: string) => state.members.find((m) => m.id === id),
    [state.members]
  );

  const statsFor = useCallback(
    (memberId: string, game: GameId): MemberGameStats => {
      let wins = 0;
      let losses = 0;
      let draws = 0;
      for (const match of state.matches) {
        if (match.game !== game || !match.participants.includes(memberId)) continue;
        if (match.winnerId === null) draws += 1;
        else if (match.winnerId === memberId) wins += 1;
        else losses += 1;
      }
      return { wins, losses, draws };
    },
    [state.matches]
  );

  const bestTetris = useCallback(
    (memberId: string) => {
      let best: TetrisScore | undefined;
      for (const s of state.tetrisScores) {
        if (s.memberId !== memberId) continue;
        if (!best || s.score > best.score) best = s;
      }
      return best;
    },
    [state.tetrisScores]
  );

  const value: UndergroundStore = {
    ...state,
    ready,
    addMember,
    updateMember,
    removeMember,
    recordMatch,
    addTetrisScore,
    saveCampaign,
    deleteCampaign,
    memberById,
    statsFor,
    bestTetris,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useUnderground(): UndergroundStore {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useUnderground must be used within UndergroundProvider");
  return ctx;
}
