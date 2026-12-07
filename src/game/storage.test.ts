import { describe, expect, it } from "vitest";
import type { RoundResult, Session } from "./session";
import { EMPTY_SAVE, parseSave, statsFrom, withSession, type SaveFile } from "./storage";
import { tierOf, TIERS } from "./tiers";

function finished(dateKey: string, kilotons: number[], outcome: RoundResult["outcome"] = "open"): Session {
  return {
    dateKey,
    phase: { kind: "debrief" },
    results: kilotons.map((value, index) => ({
      questionId: `q${index}`,
      outcome,
      answerId: `a${index}`,
      kilotons: value,
    })),
  };
}

const saveWith = (...sessions: Session[]): SaveFile => sessions.reduce(withSession, EMPTY_SAVE);

describe("parseSave", () => {
  it("falls back to an empty save for missing, broken or foreign data", () => {
    expect(parseSave(null)).toBe(EMPTY_SAVE);
    expect(parseSave("{not json")).toBe(EMPTY_SAVE);
    expect(parseSave('{"version":99}')).toBe(EMPTY_SAVE);
    expect(parseSave("[]")).toBe(EMPTY_SAVE);
  });

  it("round-trips a save and repairs missing settings", () => {
    const save = saveWith(finished("2026-12-06", [100]));
    expect(parseSave(JSON.stringify(save))).toEqual(save);
    expect(parseSave('{"version":1,"settings":{"sound":false}}').settings).toEqual({ sound: false, timer: true });
  });
});

describe("withSession", () => {
  it("adds uncovered theories to the locker once, and never the official story", () => {
    const session: Session = {
      dateKey: "2026-12-06",
      phase: { kind: "revealed" },
      results: [
        { questionId: "q1", outcome: "nuke", answerId: "donut", kilotons: 1000 },
        { questionId: "q2", outcome: "sheep", answerId: "round", kilotons: 0 },
        { questionId: "q3", outcome: "redacted", answerId: null, kilotons: 0 },
      ],
    };
    const save = withSession(withSession(EMPTY_SAVE, session), session);
    expect(save.found).toEqual({ q1: ["donut"] });
  });
});

describe("statsFrom", () => {
  it("is all zeroes for a new player", () => {
    expect(statsFrom(EMPTY_SAVE, "2026-12-06")).toEqual({
      played: 0, streak: 0, bestStreak: 0, totalKilotons: 0, bestKilotons: 0, nukes: 0,
    });
  });

  it("counts a streak that includes today", () => {
    const save = saveWith(finished("2026-12-05", [100]), finished("2026-12-06", [250]), finished("2026-12-07", [100]));
    expect(statsFrom(save, "2026-12-07")).toMatchObject({ played: 3, streak: 3, bestStreak: 3, totalKilotons: 450, bestKilotons: 250 });
  });

  it("keeps yesterday's streak alive until today is played", () => {
    const save = saveWith(finished("2026-12-05", [100]), finished("2026-12-06", [100]));
    expect(statsFrom(save, "2026-12-07").streak).toBe(2);
  });

  it("breaks the streak after a missed day but remembers the best", () => {
    const save = saveWith(finished("2026-11-29", [100]), finished("2026-11-30", [100]), finished("2026-12-01", [100]), finished("2026-12-06", [100]));
    expect(statsFrom(save, "2026-12-07")).toMatchObject({ streak: 1, bestStreak: 3 });
    expect(statsFrom(save, "2026-12-09").streak).toBe(0);
  });

  it("carries a streak across a month boundary", () => {
    const save = saveWith(finished("2026-12-31", [100]), finished("2027-01-01", [100]));
    expect(statsFrom(save, "2027-01-01").streak).toBe(2);
  });

  it("ignores unfinished sessions and counts nukes", () => {
    const unfinished: Session = { ...finished("2026-12-06", [1000], "nuke"), phase: { kind: "revealed" } };
    const save = saveWith(unfinished, finished("2026-12-05", [1000, 1000], "nuke"));
    expect(statsFrom(save, "2026-12-06")).toMatchObject({ played: 1, nukes: 2, streak: 1 });
  });
});

describe("tierOf", () => {
  it("maps shares onto the ladder at each boundary", () => {
    const at = (share: number) => tierOf({ official: false, share });
    expect([100, 31, 30, 19, 18, 11, 10, 6, 5, 1].map(at)).toEqual([
      "open", "open", "awake", "awake", "rabbit", "rabbit", "galaxy", "galaxy", "nuke", "nuke",
    ]);
    expect(tierOf({ official: true, share: 0 })).toBe("sheep");
  });

  it("pays more for every step up the ladder", () => {
    const yields = TIERS.map((tier) => tier.kilotons);
    expect(yields).toEqual([...yields].sort((a, b) => a - b));
  });
});
