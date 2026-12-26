# The Underground

A cyberpunk-themed game den. Add your people to the roster, then face off in
chess, checkers, and tetris — or jack the whole crew into the **Neon Dungeon**,
a DnD-style adventure narrated by an AI dungeon master.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### AI dungeon master (optional)

The Neon Dungeon needs an OpenAI API key. Copy `.env.example` to `.env.local`
and set your key:

```bash
OPENAI_API_KEY=sk-...
# optional, defaults to gpt-4o-mini
OPENAI_MODEL=gpt-4o-mini
```

Everything else (roster, chess, checkers, tetris) works without any keys.

## How it works

- **Roster** — add members with a handle and a neon signature color. Wins,
  losses, tetris high scores, and dungeon runs are tracked per member.
- **Chess** — full rules via [chess.js](https://github.com/jhlywa/chess.js)
  (check, checkmate, castling, en passant; pawns auto-promote to queens).
- **Checkers** — American rules: mandatory captures, multi-jumps, kings.
- **Tetris** — 7-bag randomizer, ghost piece, hard/soft drop, levels, and a
  shared high-score board.
- **Neon Dungeon** — pick a party, characters are auto-rolled (archetype,
  BODY/REFLEX/TECH/COOL, HP), and the AI DM runs a campaign set in
  Neo-Kowloon. Campaigns save locally and can be resumed.

All data is stored in your browser's localStorage — no database, no accounts.
Games are played same-screen (two people at one machine).

## Stack

- Next.js (App Router) + React + TypeScript
- Tailwind CSS v4 with a custom neon/CRT theme
- chess.js for chess rules; custom engines for checkers and tetris
- OpenAI API (server-side route) for the dungeon master
