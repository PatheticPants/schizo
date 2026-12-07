import { describe, expect, it } from "vitest";
import { QUESTION_BANK } from "../content/bank";
import { dossierFor, PROTOCOLS, type Dossier } from "./daily";
import { kilotonsFor, maxKilotons, rankFor, RANKS } from "./scoring";
import { advance, LEAD_IN_MS, newSession, restore, roundIndex, totalKilotons, type Session } from "./session";
import { shareText } from "./share";
import { tierOf, type TierId } from "./tiers";

const dossier = dossierFor(new Date(2026, 11, 6, 12), QUESTION_BANK);
const NOW = 1_000_000;

function answerOfTier(session: Session, in_: Dossier, wanted: TierId): string {
  const question = in_.questions[session.results.length];
  const answer = question?.answers.find((candidate) => tierOf(candidate) === wanted);
  if (!answer) throw new Error(`No ${wanted} answer`);
  return answer.id;
}

/** Plays a whole dossier, answering every question at the given tier. */
function playThrough(in_: Dossier, wanted: TierId): Session {
  let session = advance(newSession(in_), { type: "open", now: NOW, timed: true }, in_);
  for (let round = 0; round < in_.questions.length; round++) {
    session = advance(session, { type: "answer", answerId: answerOfTier(session, in_, wanted) }, in_);
    session = advance(session, { type: "next", now: NOW, timed: true }, in_);
  }
  return session;
}

describe("advance", () => {
  it("starts in the briefing and opens onto a timed first question", () => {
    const opened = advance(newSession(dossier), { type: "open", now: NOW, timed: true }, dossier);
    expect(opened.phase).toEqual({
      kind: "asking",
      deadline: NOW + LEAD_IN_MS + dossier.protocol.seconds * 1000,
      misses: 0,
    });
    expect(roundIndex(opened)).toBe(0);
  });

  it("sets no deadline when the player has turned the timer off", () => {
    const opened = advance(newSession(dossier), { type: "open", now: NOW, timed: false }, dossier);
    expect(opened.phase).toMatchObject({ kind: "asking", deadline: null });
  });

  it("records an answer with its tier and yield, then reveals it", () => {
    const opened = advance(newSession(dossier), { type: "open", now: NOW, timed: true }, dossier);
    const answered = advance(opened, { type: "answer", answerId: answerOfTier(opened, dossier, "nuke") }, dossier);
    expect(answered.phase.kind).toBe("revealed");
    expect(answered.results[0]).toMatchObject({ outcome: "nuke", kilotons: 1000 });
    expect(roundIndex(answered)).toBe(0);
  });

  it("counts unrecognised guesses without ending the round", () => {
    const opened = advance(newSession(dossier), { type: "open", now: NOW, timed: true }, dossier);
    const missed = advance(advance(opened, { type: "miss" }, dossier), { type: "miss" }, dossier);
    expect(missed.phase).toMatchObject({ kind: "asking", misses: 2 });
    expect(missed.results).toHaveLength(0);
  });

  it("redacts a round that runs out of time", () => {
    const opened = advance(newSession(dossier), { type: "open", now: NOW, timed: true }, dossier);
    const redacted = advance(opened, { type: "redact" }, dossier);
    expect(redacted.results[0]).toMatchObject({ outcome: "redacted", answerId: null, kilotons: 0 });
  });

  it("ignores actions that do not fit the phase", () => {
    const fresh = newSession(dossier);
    expect(advance(fresh, { type: "redact" }, dossier)).toBe(fresh);
    expect(advance(fresh, { type: "next", now: NOW, timed: true }, dossier)).toBe(fresh);
    const opened = advance(fresh, { type: "open", now: NOW, timed: true }, dossier);
    expect(advance(opened, { type: "answer", answerId: "not-an-answer" }, dossier)).toBe(opened);
    const answered = advance(opened, { type: "redact" }, dossier);
    expect(advance(answered, { type: "redact" }, dossier)).toBe(answered);
  });

  it("ends in the debrief after the last question", () => {
    const finished = playThrough(dossier, "open");
    expect(finished.phase.kind).toBe("debrief");
    expect(finished.results).toHaveLength(dossier.questions.length);
    expect(totalKilotons(finished)).toBe(500);
  });
});

describe("restore", () => {
  const opened = advance(newSession(dossier), { type: "open", now: NOW, timed: true }, dossier);

  it("starts a fresh briefing when nothing is saved", () => {
    expect(restore(undefined, dossier, NOW)).toEqual(newSession(dossier));
  });

  it("keeps a question alive while its fuse is still burning", () => {
    expect(restore(opened, dossier, NOW + 5000)).toBe(opened);
  });

  it("redacts a question whose fuse burned out while the tab was closed", () => {
    const restored = restore(opened, dossier, NOW + 60_000);
    expect(restored.phase.kind).toBe("revealed");
    expect(restored.results[0]?.outcome).toBe("redacted");
  });

  it("never expires an untimed question", () => {
    const untimed = advance(newSession(dossier), { type: "open", now: NOW, timed: false }, dossier);
    expect(restore(untimed, dossier, NOW + 86_400_000)).toBe(untimed);
  });

  it("sets aside a save made against different questions", () => {
    const finished = playThrough(dossier, "open");
    const tomorrow = dossierFor(new Date(2026, 11, 7, 12), QUESTION_BANK);
    expect(restore(finished, tomorrow, NOW)).toEqual(newSession(tomorrow));
    const edited = { ...finished, results: finished.results.map((result) => ({ ...result, questionId: "gone" })) };
    expect(restore(edited, dossier, NOW)).toEqual(newSession(dossier));
  });
});

describe("scoring", () => {
  it("pays nothing for sheep or redacted rounds", () => {
    expect(kilotonsFor("sheep", PROTOCOLS.standard, 0, 5)).toBe(0);
    expect(kilotonsFor("redacted", PROTOCOLS.standard, 0, 5)).toBe(0);
  });

  it("boosts every round under Short fuse", () => {
    expect(kilotonsFor("awake", PROTOCOLS["short-fuse"], 0, 5)).toBe(375);
    expect(maxKilotons(PROTOCOLS["short-fuse"], 5)).toBe(7500);
  });

  it("doubles only the final round under Last word", () => {
    expect(kilotonsFor("nuke", PROTOCOLS["last-word"], 3, 5)).toBe(1000);
    expect(kilotonsFor("nuke", PROTOCOLS["last-word"], 4, 5)).toBe(2000);
    expect(maxKilotons(PROTOCOLS["last-word"], 5)).toBe(6000);
  });

  it("ranks from Certified Sheep up to Walking Truth Nuke", () => {
    expect(rankFor(0, 5000).name).toBe("Certified Sheep");
    expect(rankFor(100, 5000).name).toBe("Just Asking Questions");
    expect(rankFor(5000, 5000).name).toBe("Walking Truth Nuke");
    const names = [0, 100, 800, 1800, 2800, 3800, 4800].map((kt) => rankFor(kt, 5000).name);
    expect(names).toEqual(RANKS.map((rank) => rank.name));
  });
});

describe("shareText", () => {
  it("shows one emoji per round and never an answer", () => {
    const finished = playThrough(dossier, "nuke");
    const text = shareText(dossier, finished, "https://example.test");
    expect(text).toBe(
      [
        "TINFOIL № 1 · The Classics",
        "☢️ ☢️ ☢️ ☢️ ☢️  5,000 kt",
        "Clearance: Walking Truth Nuke",
        "https://example.test",
      ].join("\n"),
    );
  });
});
