import { useEffect, useRef } from "react";
import { sfx, type SoundName } from "../audio/sfx";
import type { Dossier } from "../game/daily";
import { formatYield } from "../game/scoring";
import type { RoundResult, Session } from "../game/session";
import { outcomeName, rarityLine, tier, tierOf, type OutcomeId } from "../game/tiers";
import type { Answer, Question } from "../game/types";
import { ArrowIcon, OutcomeIcon } from "./Icons";
import { Tracker } from "./Tracker";
import { cssVars, useCountUp } from "./hooks";

/** How long the finding sits on the page before the stamp comes down on it. */
export const STAMP_DELAY_MS = 450;
/** The slam animation makes contact a little after it starts. */
const IMPACT_S = (STAMP_DELAY_MS + 170) / 1000;
/** A held Enter key must not carry straight through the reveal. */
const NEXT_GUARD_MS = 500;

const STING: Record<OutcomeId, SoundName> = {
  sheep: "sheep",
  open: "bell",
  awake: "alarm",
  rabbit: "whistle",
  galaxy: "theremin",
  nuke: "siren",
  redacted: "redact",
};

/** Scored once per result, even when React mounts the screen twice in development. */
let lastScored = "";

function score(key: string, outcome: OutcomeId) {
  if (lastScored === key) return;
  lastScored = key;
  sfx.play(outcome === "nuke" ? "nuke" : "stamp", { delay: IMPACT_S });
  sfx.play(STING[outcome], { delay: IMPACT_S + (outcome === "nuke" ? 0.5 : 0.22) });
}

interface RevealProps {
  readonly dossier: Dossier;
  readonly session: Session;
  readonly question: Question;
  readonly result: RoundResult;
  readonly onNext: () => void;
  /** Called when a Truth Nuke lands, so the whole sheet can take the hit. */
  readonly onImpact: () => void;
}

function byPopularity(a: Answer, b: Answer): number {
  if (a.official !== b.official) return a.official ? -1 : 1;
  return b.share - a.share;
}

export function Reveal({ dossier, session, question, result, onNext, onImpact }: RevealProps) {
  const answer = question.answers.find((candidate) => candidate.id === result.answerId) ?? null;
  const isLast = session.results.length >= dossier.questions.length;
  const base = result.outcome === "redacted" ? 0 : tier(result.outcome).kilotons;
  const multiplier = base > 0 ? result.kilotons / base : 1;
  const counted = useCountUp(result.kilotons, STAMP_DELAY_MS + 250, 700);
  const mountedAt = useRef(0);

  useEffect(() => {
    mountedAt.current = Date.now();
    score(`${session.dateKey}/${result.questionId}`, result.outcome);
    if (result.outcome === "nuke") onImpact();
  }, [session.dateKey, result.questionId, result.outcome, onImpact]);

  function next() {
    if (Date.now() - mountedAt.current >= NEXT_GUARD_MS) onNext();
  }

  const verdict =
    result.outcome === "redacted"
      ? "Nothing was filed. This page has been removed for your protection."
      : tier(result.outcome).verdict;

  return (
    <>
      <div className="rise">
        <Tracker dossier={dossier} session={session} />
      </div>

      <h1 className="question question--filed rise">{question.prompt}</h1>

      <section
        className="finding box rise"
        data-tier={result.outcome}
        style={cssVars({ "--i": 1, "--stamp-delay": `${STAMP_DELAY_MS}ms` })}
        aria-label="Your finding"
      >
        <p className="box__tab label">On the record</p>
        {result.outcome === "nuke" ? <div className="blast" /> : null}
        <p className="finding__said">{answer ? <>&ldquo;{answer.text}&rdquo;</> : "No answer"}</p>
        <div className="stamp-wrap">
          <p className="stamp">
            <OutcomeIcon outcome={result.outcome} />
            {outcomeName(result.outcome)}
          </p>
        </div>
        <p className="finding__verdict">{verdict}</p>
        <p className="finding__yield">
          +{formatYield(counted)}
          {multiplier !== 1 ? (
            <span className="finding__boost">
              ×{multiplier} {dossier.protocol.name.toLowerCase()}
            </span>
          ) : null}
        </p>
      </section>
      {result.outcome === "nuke" ? (
        <div className="flash" style={cssVars({ "--stamp-delay": `${STAMP_DELAY_MS}ms` })} />
      ) : null}

      <section className="ledger">
        <h2 className="label rise" style={cssVars({ "--i": 8 })}>
          The full file: every answer we accept
        </h2>
        <ol className="ledger__rows">
          {[...question.answers].sort(byPopularity).map((entry, index) => {
            const yours = entry.id === answer?.id;
            return (
              <li
                key={entry.id}
                className="ledger__row rise"
                data-tier={tierOf(entry)}
                data-yours={yours}
                style={cssVars({ "--i": 8.5 + index * 0.6 })}
              >
                <OutcomeIcon className="ledger__icon" outcome={tierOf(entry)} size={24} />
                <p className="ledger__answer">
                  {entry.text}
                  {yours ? <span className="ledger__you">You</span> : null}
                </p>
                <p className="ledger__share data">
                  {entry.official ? "Official" : `${entry.share}%`}
                  <span className="ledger__tier">{outcomeName(tierOf(entry))}</span>
                  <span className="visually-hidden">{rarityLine(entry)}</span>
                </p>
                <p className="ledger__note">{entry.note}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="actions">
        <button type="button" className="button button--wide" onClick={next} autoFocus>
          {isLast ? "Read the debrief" : "Next question"}
          <ArrowIcon />
        </button>
      </div>
    </>
  );
}
