"use client";

import { useEffect, useRef, useState } from "react";
import { newId, useUnderground } from "@/lib/store";
import type { Campaign, CharacterSheet, DungeonMessage, Member } from "@/lib/types";
import {
  COLOR_TEXT,
  EmptyRosterNotice,
  MemberAvatar,
  NeonButton,
  PageTitle,
  Panel,
} from "@/components/ui";

const ARCHETYPES = ["Netrunner", "Street Samurai", "Techie", "Fixer", "Chrome Doc", "Nomad"];

function d(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

function rollStat(): number {
  return d(4) + d(4) + 2; // 4-10
}

function makeCharacter(member: Member): CharacterSheet {
  const stats = { body: rollStat(), reflex: rollStat(), tech: rollStat(), cool: rollStat() };
  return {
    memberId: member.id,
    handle: member.handle,
    archetype: ARCHETYPES[Math.floor(Math.random() * ARCHETYPES.length)],
    stats,
    hp: 8 + stats.body,
    maxHp: 8 + stats.body,
  };
}

export default function DungeonPage() {
  const store = useUnderground();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [campaign?.messages.length, thinking]);

  const persist = (c: Campaign) => {
    setCampaign(c);
    store.saveCampaign(c);
  };

  const callDm = async (c: Campaign) => {
    setThinking(true);
    setError(null);
    try {
      const res = await fetch("/api/dm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ party: c.party, messages: c.messages }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setError(data.error ?? "The DM uplink dropped. Try again.");
        return;
      }
      persist({
        ...c,
        updatedAt: Date.now(),
        messages: [...c.messages, { role: "dm", content: data.text, at: Date.now() }],
      });
    } catch {
      setError("Network error — is the dev server still running?");
    } finally {
      setThinking(false);
    }
  };

  const startCampaign = () => {
    const party = selectedIds
      .map((id) => store.memberById(id))
      .filter((m): m is Member => Boolean(m))
      .map(makeCharacter);
    if (party.length === 0) return;
    const c: Campaign = {
      id: newId(),
      title: title.trim() || `Run ${new Date().toLocaleDateString()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      party,
      messages: [
        {
          role: "party",
          content:
            "We are ready. Set the scene in Neo-Kowloon and give us our first job. Introduce each of us briefly based on our sheets.",
          at: Date.now(),
        },
      ],
    };
    store.recordMatch({
      game: "dungeon",
      participants: party.map((p) => p.memberId),
      winnerId: null,
      detail: c.title,
    });
    persist(c);
    setSelectedIds([]);
    setTitle("");
    void callDm(c);
  };

  const sendAction = () => {
    if (!campaign || !input.trim() || thinking) return;
    const c: Campaign = {
      ...campaign,
      updatedAt: Date.now(),
      messages: [...campaign.messages, { role: "party", content: input.trim(), at: Date.now() }],
    };
    setInput("");
    persist(c);
    void callDm(c);
  };

  const rollDice = (sides: number, character?: CharacterSheet) => {
    if (!campaign || thinking) return;
    const result = d(sides);
    const who = character ? character.handle.toUpperCase() : "The party";
    const c: Campaign = {
      ...campaign,
      updatedAt: Date.now(),
      messages: [
        ...campaign.messages,
        { role: "roll", content: `${who} rolls d${sides}: ${result}`, at: Date.now() },
      ],
    };
    persist(c);
    void callDm(c);
  };

  if (store.ready && store.members.length === 0) {
    return (
      <div className="space-y-6">
        <PageTitle title="Neon Dungeon" accent="AI dungeon master" />
        <EmptyRosterNotice />
      </div>
    );
  }

  // ---------- Campaign lobby ----------
  if (!campaign) {
    return (
      <div className="space-y-6">
        <PageTitle title="Neon Dungeon" accent="AI dungeon master" />

        <Panel color="green">
          <h2 className="mb-3 font-display text-sm uppercase tracking-widest neon-text-green">
            Assemble a party
          </h2>
          <div className="mb-4 flex flex-wrap gap-2">
            {store.members.map((m) => {
              const on = selectedIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() =>
                    setSelectedIds((ids) =>
                      on ? ids.filter((id) => id !== m.id) : [...ids, m.id]
                    )
                  }
                  className={`flex items-center gap-2 rounded border px-3 py-1.5 transition-all cursor-pointer ${
                    on ? "border-neon-green/70 bg-neon-green/10" : "border-white/15 opacity-60 hover:opacity-100"
                  }`}
                >
                  <MemberAvatar member={m} size={24} />
                  <span className={`font-display text-xs uppercase tracking-wider ${COLOR_TEXT[m.color]}`}>
                    {m.handle}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1 text-xs uppercase tracking-widest text-muted">
              Campaign name
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Kowloon Job"
                maxLength={48}
                className="w-56 rounded border border-neon-green/40 bg-surface-2 px-3 py-2 text-sm text-foreground outline-none focus:border-neon-green"
              />
            </label>
            <NeonButton color="green" onClick={startCampaign} disabled={selectedIds.length === 0}>
              Jack into the dungeon
            </NeonButton>
          </div>
          <p className="mt-3 text-xs text-muted">
            Characters are rolled automatically — archetype, stats, and HP. The AI dungeon master
            narrates; you type what the party does and roll when asked.
          </p>
        </Panel>

        {store.campaigns.length > 0 && (
          <Panel>
            <h2 className="mb-3 font-display text-sm uppercase tracking-widest text-muted">
              Saved campaigns
            </h2>
            <ul className="space-y-2">
              {store.campaigns.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="neon-text-green">{c.title}</span>
                    <span className="ml-2 text-xs text-muted">
                      {c.party.map((p) => p.handle).join(", ")} ·{" "}
                      {new Date(c.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <NeonButton color="green" className="!px-2 !py-1 !text-[10px]" onClick={() => setCampaign(c)}>
                      Resume
                    </NeonButton>
                    <NeonButton color="red" className="!px-2 !py-1 !text-[10px]" onClick={() => store.deleteCampaign(c.id)}>
                      Delete
                    </NeonButton>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    );
  }

  // ---------- Active campaign ----------
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PageTitle title={campaign.title} />
        <NeonButton color="magenta" onClick={() => setCampaign(null)}>
          Exit to lobby
        </NeonButton>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <Panel color="green" className="flex h-[32rem] flex-col !p-0">
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {campaign.messages.map((m, i) => (
              <MessageBubble key={i} message={m} />
            ))}
            {thinking && (
              <p className="text-sm neon-text-green">
                The DM is weaving the story<span className="blink-cursor" />
              </p>
            )}
            {error && (
              <p className="rounded border border-neon-red/50 bg-neon-red/10 p-2 text-sm text-neon-red">
                {error}
              </p>
            )}
          </div>
          <div className="border-t border-neon-green/30 p-3">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendAction()}
                placeholder="What does the party do?"
                disabled={thinking}
                className="flex-1 rounded border border-neon-green/40 bg-surface-2 px-3 py-2 text-sm text-foreground outline-none focus:border-neon-green disabled:opacity-50"
              />
              <NeonButton color="green" onClick={sendAction} disabled={thinking || !input.trim()}>
                Send
              </NeonButton>
            </div>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel color="yellow">
            <h3 className="mb-2 font-display text-xs uppercase tracking-widest neon-text-yellow">
              Dice deck
            </h3>
            <div className="mb-2 flex flex-wrap gap-2">
              {[20, 12, 10, 6].map((sides) => (
                <NeonButton
                  key={sides}
                  color="yellow"
                  className="!px-3 !py-1 !text-xs"
                  onClick={() => rollDice(sides)}
                  disabled={thinking}
                >
                  d{sides}
                </NeonButton>
              ))}
            </div>
            <div className="space-y-1">
              {campaign.party.map((p) => (
                <button
                  key={p.memberId}
                  onClick={() => rollDice(20, p)}
                  disabled={thinking}
                  className="block w-full rounded border border-white/10 px-2 py-1 text-left text-xs text-muted hover:border-neon-yellow/50 hover:text-foreground cursor-pointer disabled:opacity-40"
                >
                  {p.handle.toUpperCase()} rolls d20
                </button>
              ))}
            </div>
          </Panel>

          <Panel color="cyan">
            <h3 className="mb-2 font-display text-xs uppercase tracking-widest neon-text-cyan">
              The party
            </h3>
            <ul className="space-y-3">
              {campaign.party.map((p) => (
                <li key={p.memberId} className="text-xs">
                  <div className="font-display uppercase tracking-wider">
                    {p.handle} <span className="text-muted">— {p.archetype}</span>
                  </div>
                  <div className="text-muted">
                    BODY {p.stats.body} · REF {p.stats.reflex} · TECH {p.stats.tech} · COOL {p.stats.cool}
                  </div>
                  <div className="neon-text-green">HP {p.hp}/{p.maxHp}</div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: DungeonMessage }) {
  if (message.role === "dm") {
    return (
      <div className="rounded border border-neon-green/25 bg-neon-green/5 p-3 text-sm leading-relaxed whitespace-pre-wrap">
        <span className="mb-1 block font-display text-[10px] uppercase tracking-widest neon-text-green">
          Dungeon Master
        </span>
        {message.content}
      </div>
    );
  }
  if (message.role === "roll") {
    return (
      <p className="text-sm neon-text-yellow">🎲 {message.content}</p>
    );
  }
  return (
    <div className="ml-8 rounded border border-neon-cyan/25 bg-neon-cyan/5 p-3 text-sm">
      <span className="mb-1 block font-display text-[10px] uppercase tracking-widest neon-text-cyan">
        The party
      </span>
      {message.content}
    </div>
  );
}
