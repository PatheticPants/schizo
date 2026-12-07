import type { Question } from "../game/types";
import { ancients } from "./questions/ancients";
import { celebs } from "./questions/celebs";
import { classics } from "./questions/classics";
import { cosmos } from "./questions/cosmos";
import { cryptids } from "./questions/cryptids";
import { glitch } from "./questions/glitch";
import { government } from "./questions/government";

/** Every question the bureau has on file. Add a question to a desk file and it joins the rotation. */
export const QUESTION_BANK: readonly Question[] = [
  ...classics,
  ...cosmos,
  ...cryptids,
  ...government,
  ...ancients,
  ...celebs,
  ...glitch,
];

const BY_ID = new Map(QUESTION_BANK.map((question) => [question.id, question]));

export function questionById(id: string): Question | undefined {
  return BY_ID.get(id);
}

/** Theories on file, the denominator of the evidence locker. Official stories do not count. */
export const THEORY_COUNT = QUESTION_BANK.reduce(
  (sum, question) => sum + question.answers.filter((answer) => !answer.official).length,
  0,
);
