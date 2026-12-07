import type { Desk, DeskId } from "../game/types";

/** One desk per weekday, indexed by `Date.getDay()`. */
export const DESKS: readonly Desk[] = [
  {
    id: "classics",
    weekday: 0,
    name: "The Classics",
    brief: "The greatest hits. Theories your uncle brings to every barbecue.",
  },
  {
    id: "cosmos",
    weekday: 1,
    name: "Suspicious Skies",
    brief: "Flat Earth, fake space and whatever NASA is up to this week.",
  },
  {
    id: "cryptids",
    weekday: 2,
    name: "Cryptid Affairs",
    brief: "Things in the woods, things in the lake, things in a nice black suit.",
  },
  {
    id: "government",
    weekday: 3,
    name: "The Deep State Desk",
    brief: "Black budgets, black helicopters and suspiciously many mattress stores.",
  },
  {
    id: "ancients",
    weekday: 4,
    name: "Ancient Mysteries",
    brief: "Who stacked the big rocks, and why it was definitely not who they say.",
  },
  {
    id: "celebs",
    weekday: 5,
    name: "Celebrity Clone Division",
    brief: "Replaced, immortal, or working the fryer at a Burger King in Michigan.",
  },
  {
    id: "glitch",
    weekday: 6,
    name: "Glitches in the Matrix",
    brief: "Reality has bugs. Somebody has to file the tickets.",
  },
];

export function deskById(id: DeskId): Desk {
  const desk = DESKS.find((candidate) => candidate.id === id);
  if (!desk) throw new Error(`Unknown desk: ${id}`);
  return desk;
}

export function deskForWeekday(weekday: number): Desk {
  const desk = DESKS.find((candidate) => candidate.weekday === weekday);
  if (!desk) throw new Error(`No desk for weekday ${weekday}`);
  return desk;
}
