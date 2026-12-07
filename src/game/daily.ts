import { deskForWeekday } from "../content/desks";
import { hashSeed, seededPick, seededShuffle } from "./rng";
import type { Desk, Question } from "./types";

export const QUESTIONS_PER_DOSSIER = 5;

/** Local calendar date of dossier № 1. */
const EPOCH = { year: 2026, month: 12, day: 6 } as const;

const DAY_MS = 86_400_000;

/**
 * A protocol is the day's rule twist. Most days run Standard. The others
 * change the pace or the stakes so that two visits in a row do not feel alike.
 */
export interface Protocol {
  readonly id: "standard" | "short-fuse" | "last-word";
  readonly name: string;
  readonly brief: string;
  /** Seconds on the fuse for each question. */
  readonly seconds: number;
  /** Multiplier on every yield. */
  readonly boost: number;
  /** Extra multiplier on the final question only. */
  readonly finaleBoost: number;
}

export const PROTOCOLS = {
  standard: {
    id: "standard",
    name: "Standard protocol",
    brief: "Twenty-five seconds a question. No tricks. That we will admit to.",
    seconds: 25,
    boost: 1,
    finaleBoost: 1,
  },
  "short-fuse": {
    id: "short-fuse",
    name: "Short fuse",
    brief: "Fifteen seconds a question. Every yield is worth half again.",
    seconds: 15,
    boost: 1.5,
    finaleBoost: 1,
  },
  "last-word": {
    id: "last-word",
    name: "Last word",
    brief: "Twenty-five seconds a question. The final answer counts double.",
    seconds: 25,
    boost: 1,
    finaleBoost: 2,
  },
} as const satisfies Record<string, Protocol>;

export interface Dossier {
  /** 1 on launch day, counting up by one each local day. */
  readonly number: number;
  /** Local calendar date as YYYY-MM-DD. The key a day's play is saved under. */
  readonly dateKey: string;
  readonly desk: Desk;
  readonly protocol: Protocol;
  readonly questions: readonly Question[];
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function dateKeyOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The local midnight a date key names. */
export function dateFromKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/** Whole local days since launch. Counted on calendar dates so DST cannot skew it. */
export function dayIndexOf(date: Date): number {
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const launch = Date.UTC(EPOCH.year, EPOCH.month - 1, EPOCH.day);
  return Math.max(0, Math.round((today - launch) / DAY_MS));
}

function protocolFor(dayIndex: number): Protocol {
  // Launch day teaches the base game. Twists start on day two.
  if (dayIndex === 0) return PROTOCOLS.standard;
  return seededPick<Protocol>(
    [
      [PROTOCOLS.standard, 4],
      [PROTOCOLS["short-fuse"], 2],
      [PROTOCOLS["last-word"], 2],
    ],
    hashSeed(`protocol:${dayIndex}`),
  );
}

/**
 * The questions a desk asks on its `visit`-th appearance.
 *
 * The desk's pool is shuffled and dealt out five at a time, so nothing
 * repeats until the pool runs dry. Then it is reshuffled with a new seed,
 * which also changes which questions share a day.
 */
export function dealQuestions(pool: readonly Question[], deskId: string, visit: number): Question[] {
  const visitsPerCycle = Math.max(1, Math.floor(pool.length / QUESTIONS_PER_DOSSIER));
  const cycle = Math.floor(visit / visitsPerCycle);
  const offset = (visit % visitsPerCycle) * QUESTIONS_PER_DOSSIER;
  return seededShuffle(pool, hashSeed(`${deskId}:${cycle}`)).slice(offset, offset + QUESTIONS_PER_DOSSIER);
}

/** Everything about the puzzle for the local day `date` falls on. Same date, same dossier, for everyone. */
export function dossierFor(date: Date, bank: readonly Question[]): Dossier {
  const dayIndex = dayIndexOf(date);
  const desk = deskForWeekday(date.getDay());
  const pool = bank.filter((candidate) => candidate.desk === desk.id);
  return {
    number: dayIndex + 1,
    dateKey: dateKeyOf(date),
    desk,
    protocol: protocolFor(dayIndex),
    questions: dealQuestions(pool, desk.id, Math.floor(dayIndex / 7)),
  };
}

/** Milliseconds until the next local midnight, when the next dossier unlocks. */
export function msUntilNextDossier(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}
