"use client";

import Link from "next/link";
import type { Member, NeonColor } from "@/lib/types";

export const COLOR_TEXT: Record<NeonColor, string> = {
  cyan: "neon-text-cyan",
  magenta: "neon-text-magenta",
  yellow: "neon-text-yellow",
  green: "neon-text-green",
  red: "text-neon-red",
};

export const COLOR_BORDER: Record<NeonColor, string> = {
  cyan: "neon-border-cyan",
  magenta: "neon-border-magenta",
  yellow: "neon-border-yellow",
  green: "neon-border-green",
  red: "border-neon-red/50",
};

export const COLOR_BG: Record<NeonColor, string> = {
  cyan: "bg-neon-cyan",
  magenta: "bg-neon-magenta",
  yellow: "bg-neon-yellow",
  green: "bg-neon-green",
  red: "bg-neon-red",
};

export function MemberAvatar({ member, size = 36 }: { member: Member; size?: number }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-display font-bold uppercase ${COLOR_BORDER[member.color]} ${COLOR_TEXT[member.color]} bg-surface`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      title={member.name || member.handle}
    >
      {member.handle.slice(0, 2)}
    </span>
  );
}

export function MemberChip({ member }: { member: Member }) {
  return (
    <span className="inline-flex items-center gap-2">
      <MemberAvatar member={member} size={26} />
      <span className={`font-display text-sm tracking-wide ${COLOR_TEXT[member.color]}`}>
        {member.handle}
      </span>
    </span>
  );
}

export function PageTitle({ title, accent }: { title: string; accent?: string }) {
  return (
    <h1 className="font-display text-3xl md:text-4xl font-bold uppercase tracking-widest mb-1">
      <span className="glitch neon-text-cyan" data-text={title}>
        {title}
      </span>
      {accent ? <span className="neon-text-magenta ml-3 text-xl align-middle">{accent}</span> : null}
    </h1>
  );
}

export function Panel({
  children,
  color = "cyan",
  className = "",
}: {
  children: React.ReactNode;
  color?: NeonColor;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border bg-surface/80 backdrop-blur-sm p-4 ${COLOR_BORDER[color]} ${className}`}>
      {children}
    </div>
  );
}

export function NeonButton({
  children,
  onClick,
  color = "cyan",
  disabled = false,
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  color?: NeonColor;
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded border px-4 py-2 font-display text-sm uppercase tracking-widest transition-all cursor-pointer
        ${COLOR_BORDER[color]} ${COLOR_TEXT[color]}
        hover:brightness-125 hover:scale-[1.02] active:scale-[0.98]
        disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:scale-100 ${className}`}
    >
      {children}
    </button>
  );
}

export function PlayerSelect({
  members,
  value,
  onChange,
  label,
  excludeId,
}: {
  members: Member[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  excludeId?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs uppercase tracking-widest text-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-neon-cyan/40 bg-surface-2 px-3 py-2 text-sm text-foreground outline-none focus:border-neon-cyan"
      >
        <option value="">— select member —</option>
        {members
          .filter((m) => m.id !== excludeId)
          .map((m) => (
            <option key={m.id} value={m.id}>
              {m.handle}
            </option>
          ))}
      </select>
    </label>
  );
}

export function EmptyRosterNotice() {
  return (
    <Panel color="magenta" className="text-center py-8">
      <p className="font-display uppercase tracking-widest neon-text-magenta mb-2">
        No members in the roster
      </p>
      <p className="text-sm text-muted">
        Head to the <Link href="/roster" className="neon-text-cyan underline">Roster</Link> and
        jack some people in before starting a game.
      </p>
    </Panel>
  );
}
