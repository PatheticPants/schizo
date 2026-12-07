import type { Dossier } from "./daily";
import { kilotonsFor } from "./scoring";
import { tierOf, type OutcomeId } from "./tiers";
import type { Answer, Question } from "./types";

/** Time the question takes to appear before its fuse starts burning. */
export const LEAD_IN_MS = 900;

export interface RoundResult {
  readonly questionId: string;
  readonly outcome: OutcomeId;
  /** The answer on the record, or null when the round was redacted. */
  readonly answerId: string | null;
  readonly kilotons: number;
}

export type Phase =
  | { readonly kind: "briefing" }
  /** `deadline` is an epoch timestamp, or null when the player has turned the timer off. */
  | { readonly kind: "asking"; readonly deadline: number | null; readonly misses: number }
  | { readonly kind: "revealed" }
  | { readonly kind: "debrief" };

/** One player's run at one day's dossier. Plain data, so it can be saved as is. */
export interface Session {
  readonly dateKey: string;
  readonly results: readonly RoundResult[];
  readonly phase: Phase;
}

export type Action =
  | { readonly type: "open"; readonly now: number; readonly timed: boolean }
  | { readonly type: "answer"; readonly answerId: string }
  | { readonly type: "miss" }
  | { readonly type: "redact" }
  | { readonly type: "next"; readonly now: number; readonly timed: boolean };

export function newSession(dossier: Dossier): Session {
  return { dateKey: dossier.dateKey, results: [], phase: { kind: "briefing" } };
}

/** Index of the question being asked or just revealed. */
export function roundIndex(session: Session): number {
  return session.phase.kind === "revealed" ? session.results.length - 1 : session.results.length;
}

export function totalKilotons(session: Session): number {
  return session.results.reduce((sum, result) => sum + result.kilotons, 0);
}

function asking(dossier: Dossier, now: number, timed: boolean): Phase {
  const deadline = timed ? now + LEAD_IN_MS + dossier.protocol.seconds * 1000 : null;
  return { kind: "asking", deadline, misses: 0 };
}

function record(session: Session, dossier: Dossier, question: Question, answer: Answer | null): Session {
  const outcome: OutcomeId = answer ? tierOf(answer) : "redacted";
  const round = session.results.length;
  const result: RoundResult = {
    questionId: question.id,
    outcome,
    answerId: answer?.id ?? null,
    kilotons: kilotonsFor(outcome, dossier.protocol, round, dossier.questions.length),
  };
  return { ...session, results: [...session.results, result], phase: { kind: "revealed" } };
}

/**
 * The whole game as one pure function. Actions that make no sense in the
 * current phase return the session untouched, so a late timer or a double
 * tap can never corrupt a run.
 */
export function advance(session: Session, action: Action, dossier: Dossier): Session {
  const { phase } = session;
  switch (action.type) {
    case "open":
      if (phase.kind !== "briefing") return session;
      return { ...session, phase: asking(dossier, action.now, action.timed) };

    case "miss":
      if (phase.kind !== "asking") return session;
      return { ...session, phase: { ...phase, misses: phase.misses + 1 } };

    case "answer": {
      if (phase.kind !== "asking") return session;
      const question = dossier.questions[session.results.length];
      const answer = question?.answers.find((candidate) => candidate.id === action.answerId);
      if (!question || !answer) return session;
      return record(session, dossier, question, answer);
    }

    case "redact": {
      if (phase.kind !== "asking") return session;
      const question = dossier.questions[session.results.length];
      if (!question) return session;
      return record(session, dossier, question, null);
    }

    case "next":
      if (phase.kind !== "revealed") return session;
      if (session.results.length >= dossier.questions.length) return { ...session, phase: { kind: "debrief" } };
      return { ...session, phase: asking(dossier, action.now, action.timed) };
  }
}

/** True when a saved session was played against exactly this dossier's questions. */
function fits(session: Session, dossier: Dossier): boolean {
  return (
    session.dateKey === dossier.dateKey &&
    session.results.length <= dossier.questions.length &&
    session.results.every((result, index) => result.questionId === dossier.questions[index]?.id)
  );
}

/**
 * The session to start the page with: today's saved run if there is one,
 * otherwise a fresh briefing. A question whose fuse burned out while the tab
 * was closed is redacted, because closing the tab is not a way to buy
 * thinking time. A save that no longer matches the dossier (the question
 * bank changed under it) is set aside rather than trusted.
 */
export function restore(saved: Session | undefined, dossier: Dossier, now: number): Session {
  if (!saved || !fits(saved, dossier)) return newSession(dossier);
  const { phase } = saved;
  if (phase.kind === "asking" && phase.deadline !== null && now >= phase.deadline) {
    return advance(saved, { type: "redact" }, dossier);
  }
  return saved;
}
