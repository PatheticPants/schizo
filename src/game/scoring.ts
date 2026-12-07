import type { Protocol } from "./daily";
import { REDACTED, tier, type OutcomeId } from "./tiers";

/** Kilotons awarded for an outcome in a given round of a given protocol. */
export function kilotonsFor(outcome: OutcomeId, protocol: Protocol, round: number, rounds: number): number {
  const base = outcome === "redacted" ? REDACTED.kilotons : tier(outcome).kilotons;
  const finale = round === rounds - 1 ? protocol.finaleBoost : 1;
  return Math.round(base * protocol.boost * finale);
}

/** The most a perfect run of Truth Nukes could earn under a protocol. */
export function maxKilotons(protocol: Protocol, rounds: number): number {
  let total = 0;
  for (let round = 0; round < rounds; round++) total += kilotonsFor("nuke", protocol, round, rounds);
  return total;
}

export interface Rank {
  readonly name: string;
  /** Smallest fraction of the maximum yield that earns this rank. */
  readonly from: number;
  readonly remark: string;
}

export const RANKS: readonly Rank[] = [
  { from: 0, name: "Certified Sheep", remark: "You believed everything you were told. Bold strategy." },
  { from: 0.001, name: "Just Asking Questions", remark: "A flicker of doubt. The bureau has noted it." },
  { from: 0.15, name: "Open-Minded Citizen", remark: "You own exactly one book with a pyramid on the cover." },
  { from: 0.35, name: "Amateur Researcher", remark: "You have done your own research. Some of it." },
  { from: 0.55, name: "Basement Analyst", remark: "The corkboard is getting crowded." },
  { from: 0.75, name: "Shortwave Prophet", remark: "People cross the street when they see you coming." },
  { from: 0.95, name: "Walking Truth Nuke", remark: "They are definitely listening now." },
];

export function rankFor(kilotons: number, max: number): Rank {
  const fraction = max > 0 ? kilotons / max : 0;
  let earned = RANKS[0] as Rank;
  for (const rank of RANKS) if (fraction >= rank.from) earned = rank;
  return earned;
}

const numberFormat = new Intl.NumberFormat("en-US");

/** "1,450 kt". Yields are always quoted in kilotons of truth. */
export function formatYield(kilotons: number): string {
  return `${numberFormat.format(kilotons)} kt`;
}
