export type DeskId =
  | "classics"
  | "cosmos"
  | "cryptids"
  | "government"
  | "ancients"
  | "celebs"
  | "glitch";

/** A themed topic that owns one weekday. `weekday` follows `Date.getDay()`: 0 is Sunday. */
export interface Desk {
  readonly id: DeskId;
  readonly weekday: number;
  readonly name: string;
  readonly brief: string;
}

export interface Answer {
  readonly id: string;
  /** How the answer is shown once it is on the record. */
  readonly text: string;
  /** True for the mainstream answer. Every question has exactly one. */
  readonly official: boolean;
  /**
   * Percentage of free thinkers (everyone who rejected the official story)
   * who gave this answer. Shares of a question's theories sum to 100. The
   * official story carries 0.
   */
  readonly share: number;
  /** Other phrasings a player might type. Compared after normalisation. */
  readonly aliases: readonly string[];
  /** One line of lore shown after the reveal. */
  readonly note: string;
}

export interface Question {
  readonly id: string;
  readonly desk: DeskId;
  readonly prompt: string;
  readonly answers: readonly Answer[];
}
