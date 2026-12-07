import { QUESTION_BANK, THEORY_COUNT } from "../content/bank";
import { DESKS } from "../content/desks";
import type { SaveFile } from "../game/storage";
import { tierOf } from "../game/tiers";
import type { Answer } from "../game/types";
import { OutcomeIcon } from "./Icons";

function rarestFirst(a: Answer, b: Answer): number {
  return a.share - b.share;
}

/** Every theory the player has uncovered, filed by desk. The long game. */
export function Locker({ found, total }: { found: SaveFile["found"]; total: number }) {
  return (
    <>
      <p className="body">
        {total === 0
          ? `The locker is empty. Every theory you uncover is filed here, and there are ${THEORY_COUNT} on record.`
          : `${total} of ${THEORY_COUNT} theories uncovered. The official stories do not count. Nobody collects those.`}
      </p>

      {DESKS.map((desk) => {
        const questions = QUESTION_BANK.filter((question) => question.desk === desk.id);
        const theories = questions.flatMap((question) => question.answers.filter((answer) => !answer.official));
        const finds = questions
          .flatMap((question) => question.answers.filter((answer) => found[question.id]?.includes(answer.id)))
          .sort(rarestFirst);

        return (
          <section key={desk.id} className="locker__desk">
            <div className="locker__deskhead">
              <h3 className="locker__deskname">{desk.name}</h3>
              <p className="data">
                {finds.length} / {theories.length}
              </p>
            </div>
            <div className="locker__meter" aria-hidden="true">
              <span style={{ width: `${(finds.length / Math.max(1, theories.length)) * 100}%` }} />
            </div>
            {finds.length > 0 ? (
              <ul className="locker__finds">
                {finds.map((answer) => (
                  <li key={answer.id} className="chip" data-tier={tierOf(answer)}>
                    <OutcomeIcon outcome={tierOf(answer)} size={16} />
                    <span>{answer.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="facts__note">Nothing filed yet.</p>
            )}
          </section>
        );
      })}
    </>
  );
}
