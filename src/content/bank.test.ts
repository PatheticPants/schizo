import { describe, expect, it } from "vitest";
import { QUESTIONS_PER_DOSSIER } from "../game/daily";
import { normalize } from "../game/match";
import { tierOf } from "../game/tiers";
import { QUESTION_BANK } from "./bank";
import { DESKS } from "./desks";

describe("question bank", () => {
  it("gives every desk enough questions for two weeks without a repeat", () => {
    for (const desk of DESKS) {
      const count = QUESTION_BANK.filter((question) => question.desk === desk.id).length;
      expect(count, desk.id).toBeGreaterThanOrEqual(QUESTIONS_PER_DOSSIER * 2);
    }
  });

  it("uses unique question ids", () => {
    const ids = QUESTION_BANK.map((question) => question.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe.each(QUESTION_BANK.map((question) => [question.id, question] as const))("%s", (_id, question) => {
    const theories = question.answers.filter((answer) => !answer.official);

    it("has exactly one official story", () => {
      expect(question.answers.filter((answer) => answer.official)).toHaveLength(1);
    });

    it("has theory shares that sum to 100", () => {
      expect(theories.reduce((sum, answer) => sum + answer.share, 0)).toBe(100);
    });

    it("offers both ends of the ladder", () => {
      const tiers = theories.map(tierOf);
      expect(tiers).toContain("open");
      expect(tiers).toContain("nuke");
    });

    it("never accepts one phrasing for two different answers", () => {
      const owner = new Map<string, string>();
      for (const answer of question.answers) {
        for (const phrase of [answer.text, ...answer.aliases]) {
          const key = normalize(phrase);
          expect(key, `${answer.text}: "${phrase}" normalises to nothing`).not.toBe("");
          const claimed = owner.get(key);
          expect(claimed === undefined || claimed === answer.id, `"${phrase}" is claimed by ${claimed} and ${answer.id}`).toBe(true);
          owner.set(key, answer.id);
        }
      }
    });

    it("keeps notes short enough to read between questions", () => {
      for (const answer of question.answers) {
        expect(answer.note.length, answer.text).toBeGreaterThan(0);
        expect(answer.note.length, answer.text).toBeLessThanOrEqual(120);
      }
    });
  });
});
