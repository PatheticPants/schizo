import type { Answer, Question } from "./types";

/**
 * Words people put in front of an answer that carry no meaning of their own:
 * "it's a", "they are", "in the". Stripped from the start only, and never
 * the last word standing.
 */
const LEAD_INS = new Set([
  "a", "an", "the", "it", "its", "is", "was", "were", "are", "theyre", "they",
  "he", "hes", "she", "shes", "by", "in", "on", "at", "to", "for", "from",
  "of", "with", "just", "probably", "maybe", "really", "actually", "secretly",
  "obviously", "some", "that", "thats", "there", "theres",
]);

/**
 * Reduces free text to a comparable form: lower case, no accents or
 * punctuation, single spaces, no lead-in words. "It's the Illuminati!" and
 * "illuminati" both come out as "illuminati".
 */
export function normalize(raw: string): string {
  const words = raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  while (words.length > 1 && LEAD_INS.has(words[0] as string)) words.shift();
  return words.join(" ");
}

/** Optimal string alignment distance, abandoned early once it exceeds `limit`. */
export function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let twoBack: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowBest = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        (previous[j] as number) + 1,
        (current[j - 1] as number) + 1,
        (previous[j - 1] as number) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, (twoBack[j - 2] as number) + 1);
      }
      current[j] = value;
      if (value < rowBest) rowBest = value;
    }
    if (rowBest > limit) return limit + 1;
    twoBack = previous;
    previous = current;
  }
  return previous[b.length] as number;
}

/** Typos forgiven for a phrase of this length. Short words must be exact. */
function typoBudget(length: number): number {
  if (length < 5) return 0;
  return length < 9 ? 1 : 2;
}

interface Phrase {
  readonly text: string;
  readonly answer: Answer;
}

const phraseCache = new WeakMap<Question, readonly Phrase[]>();

/** Every accepted phrasing for a question, normalised, each tied to its answer. */
export function phrasesFor(question: Question): readonly Phrase[] {
  const cached = phraseCache.get(question);
  if (cached) return cached;
  const seen = new Set<string>();
  const phrases: Phrase[] = [];
  for (const answer of question.answers) {
    for (const raw of [answer.text, ...answer.aliases]) {
      const text = normalize(raw);
      if (!text || seen.has(text)) continue;
      seen.add(text);
      phrases.push({ text, answer });
    }
  }
  phraseCache.set(question, phrases);
  return phrases;
}

/** True when `phrase` appears in `text` as whole words. */
function containsPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

/** The single answer a set of phrases agrees on, or null when they disagree. */
function unanimous(phrases: readonly Phrase[]): Answer | null {
  const first = phrases[0];
  if (!first) return null;
  return phrases.every((phrase) => phrase.answer === first.answer) ? first.answer : null;
}

/**
 * Decides which answer, if any, a player's text commits to.
 *
 * Tried in order: an exact phrase, an accepted phrase inside a longer
 * sentence ("aliens built them" holds "aliens"), then a near miss within the
 * typo budget. Text that points at two different answers is no match: the
 * player has to commit to one.
 */
export function resolve(question: Question, raw: string): Answer | null {
  const text = normalize(raw);
  if (!text) return null;
  const phrases = phrasesFor(question);

  const exact = phrases.find((phrase) => phrase.text === text);
  if (exact) return exact.answer;

  const inside = phrases.filter((phrase) => phrase.text.length >= 3 && containsPhrase(text, phrase.text));
  if (inside.length > 0) {
    // "alien technology" outranks the "alien" inside it. What is left must agree.
    const outermost = inside.filter(
      (phrase) => !inside.some((other) => other !== phrase && containsPhrase(other.text, phrase.text)),
    );
    return unanimous(outermost);
  }

  let closest: Phrase[] = [];
  let closestDistance = Infinity;
  for (const phrase of phrases) {
    const budget = Math.min(typoBudget(phrase.text.length), typoBudget(text.length));
    if (budget === 0) continue;
    const distance = editDistance(text, phrase.text, budget);
    if (distance > budget || distance > closestDistance) continue;
    if (distance < closestDistance) closest = [];
    closestDistance = distance;
    closest.push(phrase);
  }
  return unanimous(closest);
}

/**
 * What the answer field offers to complete while the player is still typing.
 * A full match wins. Otherwise, three or more letters that begin a word of
 * exactly one answer's phrasings point at that answer.
 */
export function suggest(question: Question, raw: string): Answer | null {
  const resolved = resolve(question, raw);
  if (resolved) return resolved;
  const text = normalize(raw);
  if (text.length < 3) return null;
  return unanimous(phrasesFor(question).filter((phrase) => ` ${phrase.text}`.includes(` ${text}`)));
}
