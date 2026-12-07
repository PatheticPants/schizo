import type { Answer, DeskId, Question } from "../game/types";

/** Authoring shorthand. Keeps the question files readable as plain lists. */

function slug(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The mainstream answer. Scores as Sheep. */
export function official(text: string, aliases: string[], note: string): Answer {
  return { id: slug(text), text, official: true, share: 0, aliases, note };
}

/** A theory, with the share of free thinkers who give it. */
export function theory(text: string, share: number, aliases: string[], note: string): Answer {
  return { id: slug(text), text, official: false, share, aliases, note };
}

export function question(desk: DeskId, id: string, prompt: string, answers: Answer[]): Question {
  return { id: `${desk}/${id}`, desk, prompt, answers };
}
