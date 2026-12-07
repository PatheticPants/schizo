import { describe, expect, it } from "vitest";
import { QUESTION_BANK } from "../content/bank";
import { DESKS } from "../content/desks";
import {
  dateKeyOf,
  dayIndexOf,
  dealQuestions,
  dossierFor,
  msUntilNextDossier,
  PROTOCOLS,
  QUESTIONS_PER_DOSSIER,
} from "./daily";

const day = (offset: number) => new Date(2026, 11, 6 + offset, 12);

describe("dossierFor", () => {
  it("numbers launch day as dossier 1 and counts up daily", () => {
    expect(dossierFor(day(0), QUESTION_BANK).number).toBe(1);
    expect(dossierFor(day(1), QUESTION_BANK).number).toBe(2);
    expect(dossierFor(day(400), QUESTION_BANK).number).toBe(401);
  });

  it("is the same at any hour of the same local day", () => {
    const morning = dossierFor(new Date(2026, 11, 9, 0, 0, 1), QUESTION_BANK);
    const night = dossierFor(new Date(2026, 11, 9, 23, 59, 59), QUESTION_BANK);
    expect(night).toEqual(morning);
  });

  it("gives each weekday its own desk", () => {
    const week = Array.from({ length: 7 }, (_, offset) => dossierFor(day(offset), QUESTION_BANK).desk.id);
    expect(new Set(week).size).toBe(DESKS.length);
    expect(dossierFor(day(7), QUESTION_BANK).desk.id).toBe(week[0]);
  });

  it("asks five questions, all from the day's desk", () => {
    for (let offset = 0; offset < 60; offset++) {
      const dossier = dossierFor(day(offset), QUESTION_BANK);
      expect(dossier.questions).toHaveLength(QUESTIONS_PER_DOSSIER);
      expect(dossier.questions.every((question) => question.desk === dossier.desk.id)).toBe(true);
    }
  });

  it("does not repeat a question on a desk's next visit", () => {
    const first = dossierFor(day(0), QUESTION_BANK).questions.map((question) => question.id);
    const second = dossierFor(day(7), QUESTION_BANK).questions.map((question) => question.id);
    expect(first.filter((id) => second.includes(id))).toEqual([]);
  });

  it("runs the standard protocol on launch day and mixes in twists afterwards", () => {
    expect(dossierFor(day(0), QUESTION_BANK).protocol).toBe(PROTOCOLS.standard);
    const seen = new Set(Array.from({ length: 60 }, (_, offset) => dossierFor(day(offset), QUESTION_BANK).protocol.id));
    expect(seen).toEqual(new Set(["standard", "short-fuse", "last-word"]));
  });

  it("treats dates before launch as launch day", () => {
    expect(dossierFor(day(-30), QUESTION_BANK).number).toBe(1);
  });
});

describe("dealQuestions", () => {
  const pool = QUESTION_BANK.filter((question) => question.desk === "classics");

  it("uses the whole pool before reshuffling", () => {
    const dealt = [0, 1].flatMap((visit) => dealQuestions(pool, "classics", visit));
    expect(new Set(dealt).size).toBe(pool.length);
  });

  it("groups questions differently in the next cycle", () => {
    const ids = (visit: number) => dealQuestions(pool, "classics", visit).map((question) => question.id).sort();
    expect(ids(2)).not.toEqual(ids(0));
    expect(ids(2)).not.toEqual(ids(1));
  });
});

describe("calendar helpers", () => {
  it("formats the local date as a sortable key", () => {
    expect(dateKeyOf(new Date(2027, 0, 5, 23, 30))).toBe("2027-01-05");
  });

  it("counts days across a daylight-saving change", () => {
    expect(dayIndexOf(new Date(2027, 2, 15))).toBe(99);
  });

  it("counts down to local midnight", () => {
    expect(msUntilNextDossier(new Date(2026, 11, 6, 23, 59, 0))).toBe(60_000);
  });
});
