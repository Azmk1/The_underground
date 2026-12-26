import { NextResponse } from "next/server";
import OpenAI from "openai";
import type { CharacterSheet, DungeonMessage } from "@/lib/types";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are the Dungeon Master of "Neon Dungeon", a cyberpunk tabletop RPG set in the sprawling megacity of Neo-Kowloon: rain-slicked streets, corporate arcologies, black-market chrome, rogue AIs, and neon everywhere.

Rules of the table:
- Run a gritty but fun cyberpunk adventure. Keep each response to 120-220 words.
- End most responses with a clear situation and 2-3 suggested options (the party can always improvise something else).
- When an action is risky, ask ONE specific player to roll a d20 and name the stat it uses (BODY, REFLEX, TECH, or COOL). Wait for the roll result before narrating the outcome. Rolls of 15+ succeed cleanly, 8-14 succeed with a cost, 7 or less fail with consequences. Add small bonuses when the acting character's stat is 8+.
- Track injuries narratively. If a character takes a serious hit, say how much HP they lose (1-5).
- Keep the tone: neon noir with dark humor. Never break character as the DM.
- Address characters by their handle in ALL CAPS.`;

interface DmRequest {
  party: CharacterSheet[];
  messages: DungeonMessage[];
}

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "No OPENAI_API_KEY configured. Create a .env.local file with OPENAI_API_KEY=sk-... and restart the dev server.",
      },
      { status: 503 }
    );
  }

  let body: DmRequest;
  try {
    body = (await req.json()) as DmRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const partySheet = body.party
    .map(
      (c) =>
        `${c.handle.toUpperCase()} the ${c.archetype} — BODY ${c.stats.body}, REFLEX ${c.stats.reflex}, TECH ${c.stats.tech}, COOL ${c.stats.cool}, HP ${c.hp}/${c.maxHp}`
    )
    .join("\n");

  const chat: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "system", content: `The party:\n${partySheet}` },
    ...body.messages.slice(-40).map((m) => ({
      role: m.role === "dm" ? ("assistant" as const) : ("user" as const),
      content: m.role === "roll" ? `[DICE] ${m.content}` : m.content,
    })),
  ];

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: chat,
      max_tokens: 600,
      temperature: 0.9,
    });
    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      return NextResponse.json({ error: "The DM went silent. Try again." }, { status: 502 });
    }
    return NextResponse.json({ text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `DM uplink failed: ${message}` }, { status: 502 });
  }
}
