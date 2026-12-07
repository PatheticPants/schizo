import type { Dossier } from "../game/daily";
import { roundIndex, type Session } from "../game/session";
import { OutcomeIcon } from "./Icons";

/** One slot per question: filled with the tier it earned, highlighted while it is being asked. */
export function Tracker({ dossier, session }: { dossier: Dossier; session: Session }) {
  const current = roundIndex(session);
  const total = dossier.questions.length;
  const finale = current === total - 1 && dossier.protocol.finaleBoost > 1;

  return (
    <div className="round__status">
      <div className="tracker" role="img" aria-label={`Question ${current + 1} of ${total}`}>
        {dossier.questions.map((question, index) => {
          const result = session.results[index];
          const state = result ? "done" : index === current ? "current" : undefined;
          return (
            <span key={question.id} className="tracker__slot" data-state={state} data-tier={result?.outcome}>
              {result ? <OutcomeIcon outcome={result.outcome} size={16} /> : null}
            </span>
          );
        })}
      </div>
      <p className="label">
        {finale ? `Last word: counts ×${dossier.protocol.finaleBoost}` : `Question ${current + 1} of ${total}`}
      </p>
    </div>
  );
}
