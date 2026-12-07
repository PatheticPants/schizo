import { dateFromKey, dateKeyOf } from "./daily";
import type { Session } from "./session";

const STORAGE_KEY = "tinfoil:v1";

export interface Settings {
  readonly sound: boolean;
  /** Off removes the fuse for players who want, or need, unlimited time. */
  readonly timer: boolean;
}

/** Everything the game remembers about a player. Lives in localStorage. */
export interface SaveFile {
  readonly version: 1;
  readonly settings: Settings;
  /** One session per local date played, keyed by YYYY-MM-DD. */
  readonly sessions: Readonly<Record<string, Session>>;
  /** The evidence locker: theory ids uncovered so far, by question id. */
  readonly found: Readonly<Record<string, readonly string[]>>;
}

export const EMPTY_SAVE: SaveFile = {
  version: 1,
  settings: { sound: true, timer: true },
  sessions: {},
  found: {},
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Accepts anything and returns a usable save. Corrupt or foreign data falls back to empty. */
export function parseSave(raw: string | null): SaveFile {
  if (!raw) return EMPTY_SAVE;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== 1) return EMPTY_SAVE;
    const settings = isRecord(data.settings) ? data.settings : {};
    return {
      version: 1,
      settings: {
        sound: typeof settings.sound === "boolean" ? settings.sound : EMPTY_SAVE.settings.sound,
        timer: typeof settings.timer === "boolean" ? settings.timer : EMPTY_SAVE.settings.timer,
      },
      sessions: isRecord(data.sessions) ? (data.sessions as SaveFile["sessions"]) : {},
      found: isRecord(data.found) ? (data.found as SaveFile["found"]) : {},
    };
  } catch {
    return EMPTY_SAVE;
  }
}

export function loadSave(): SaveFile {
  try {
    return parseSave(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage can be blocked outright (private mode, embedded views). Play on without it.
    return EMPTY_SAVE;
  }
}

export function storeSave(save: SaveFile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Nothing useful to do: the run continues in memory.
  }
}

/** Files a session under its date and adds any newly uncovered theories to the locker. */
export function withSession(save: SaveFile, session: Session): SaveFile {
  const found: Record<string, readonly string[]> = { ...save.found };
  for (const result of session.results) {
    if (!result.answerId || result.outcome === "sheep") continue;
    const known = found[result.questionId] ?? [];
    if (!known.includes(result.answerId)) found[result.questionId] = [...known, result.answerId];
  }
  return { ...save, sessions: { ...save.sessions, [session.dateKey]: session }, found };
}

export interface Stats {
  readonly played: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly totalKilotons: number;
  readonly bestKilotons: number;
  readonly nukes: number;
}

function previousDateKey(dateKey: string): string {
  const date = dateFromKey(dateKey);
  date.setDate(date.getDate() - 1);
  return dateKeyOf(date);
}

/**
 * Career numbers, derived from finished sessions. The current streak stays
 * alive through today until midnight: it only breaks once a whole day is missed.
 */
export function statsFrom(save: SaveFile, todayKey: string): Stats {
  const finished = Object.values(save.sessions).filter((session) => session.phase.kind === "debrief");
  const days = new Set(finished.map((session) => session.dateKey));

  const runEndingOn = (dateKey: string): number => {
    let length = 0;
    for (let key = dateKey; days.has(key); key = previousDateKey(key)) length++;
    return length;
  };

  const streak = days.has(todayKey) ? runEndingOn(todayKey) : runEndingOn(previousDateKey(todayKey));
  let bestStreak = 0;
  for (const key of days) bestStreak = Math.max(bestStreak, runEndingOn(key));

  const totals = finished.map((session) => session.results.reduce((sum, result) => sum + result.kilotons, 0));
  return {
    played: finished.length,
    streak,
    bestStreak,
    totalKilotons: totals.reduce((sum, value) => sum + value, 0),
    bestKilotons: Math.max(0, ...totals),
    nukes: finished.reduce(
      (sum, session) => sum + session.results.filter((result) => result.outcome === "nuke").length,
      0,
    ),
  };
}
