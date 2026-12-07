import { BRAND } from "../brand";
import type { Dossier } from "./daily";
import { formatYield, maxKilotons, rankFor } from "./scoring";
import { totalKilotons, type Session } from "./session";
import { outcomeEmoji } from "./tiers";

/**
 * The spoiler-free result a player pastes into a group chat. One emoji per
 * question, so friends can compare runs without learning any answers.
 */
export function shareText(dossier: Dossier, session: Session, url: string): string {
  const total = totalKilotons(session);
  const rank = rankFor(total, maxKilotons(dossier.protocol, dossier.questions.length));
  const grid = session.results.map((result) => outcomeEmoji(result.outcome)).join(" ");
  return [
    `${BRAND.name.toUpperCase()} № ${dossier.number} · ${dossier.desk.name}`,
    `${grid}  ${formatYield(total)}`,
    `Clearance: ${rank.name}`,
    url,
  ].join("\n");
}
