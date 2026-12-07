import type { Answer } from "./types";

export type TierId = "sheep" | "open" | "awake" | "rabbit" | "galaxy" | "nuke";

/** What a round can end in: a tier, or nothing on the record at all. */
export type OutcomeId = TierId | "redacted";

export interface Tier {
  readonly id: TierId;
  readonly name: string;
  /** Used only in the plain-text share card. */
  readonly emoji: string;
  /** Base yield in kilotons, before any protocol multiplier. */
  readonly kilotons: number;
  /** Largest share of free thinkers an answer can hold and still earn this tier. */
  readonly maxShare: number;
  readonly verdict: string;
}

/**
 * Ordered from the most common answer to the most obscure. The lower an
 * answer's share, the further down this list it lands.
 */
export const TIERS: readonly Tier[] = [
  {
    id: "sheep",
    name: "Sheep",
    emoji: "🐑",
    kilotons: 0,
    maxShare: 0,
    verdict: "The official story. The flock thanks you for your compliance.",
  },
  {
    id: "open",
    name: "Open Minded",
    emoji: "👁️",
    kilotons: 100,
    maxShare: 100,
    verdict: "Where most free thinkers land. A gateway theory.",
  },
  {
    id: "awake",
    name: "Wide Awake",
    emoji: "⏰",
    kilotons: 250,
    maxShare: 30,
    verdict: "You read past the first page of results.",
  },
  {
    id: "rabbit",
    name: "Rabbit Hole",
    emoji: "🐇",
    kilotons: 450,
    maxShare: 18,
    verdict: "Deep. You have a favourite forum, and it has a favourite you.",
  },
  {
    id: "galaxy",
    name: "Galaxy Brain",
    emoji: "🧠",
    kilotons: 700,
    maxShare: 10,
    verdict: "Rarefied air. The red string is fully deployed.",
  },
  {
    id: "nuke",
    name: "Truth Nuke",
    emoji: "☢️",
    kilotons: 1000,
    maxShare: 5,
    verdict: "Almost nobody says this. Expect a van outside by morning.",
  },
];

export const REDACTED = {
  id: "redacted",
  name: "Redacted",
  emoji: "⬛",
  kilotons: 0,
} as const;

const BY_ID = new Map(TIERS.map((tier) => [tier.id, tier]));

export function tier(id: TierId): Tier {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown tier: ${id}`);
  return found;
}

export function outcomeName(id: OutcomeId): string {
  return id === "redacted" ? REDACTED.name : tier(id).name;
}

export function outcomeEmoji(id: OutcomeId): string {
  return id === "redacted" ? REDACTED.emoji : tier(id).emoji;
}

/** The most obscure tier whose ceiling the answer's share still fits under. */
export function tierOf(answer: Pick<Answer, "official" | "share">): TierId {
  if (answer.official) return "sheep";
  let earned: TierId = "open";
  for (const candidate of TIERS) {
    if (candidate.id !== "sheep" && answer.share <= candidate.maxShare) earned = candidate.id;
  }
  return earned;
}

/** "Only 4% of free thinkers", in the bureau's voice. */
export function rarityLine(answer: Pick<Answer, "official" | "share">): string {
  if (answer.official) return "The official story";
  const id = tierOf(answer);
  if (id === "open") return `${answer.share}% of free thinkers`;
  if (id === "nuke" || id === "galaxy") return `Only ${answer.share}% of free thinkers`;
  return `Just ${answer.share}% of free thinkers`;
}
