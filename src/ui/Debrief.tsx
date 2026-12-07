import { useEffect, useState } from "react";
import { deskForWeekday } from "../content/desks";
import { dateFromKey, dateKeyOf, msUntilNextDossier, type Dossier } from "../game/daily";
import { formatYield, maxKilotons, rankFor } from "../game/scoring";
import { totalKilotons, type Session } from "../game/session";
import { shareText } from "../game/share";
import type { Stats } from "../game/storage";
import { outcomeName } from "../game/tiers";
import { ArrowIcon, OutcomeIcon, ShareIcon } from "./Icons";
import { cssVars, useCountUp, useNow } from "./hooks";

interface DebriefProps {
  readonly dossier: Dossier;
  readonly session: Session;
  readonly stats: Stats;
  readonly onLocker: () => void;
  /** Called once midnight has passed and the next dossier can be opened. */
  readonly onNewDay: () => void;
}

const numberFormat = new Intl.NumberFormat("en-US");

function clock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const part = (value: number) => String(value).padStart(2, "0");
  return `${part(Math.floor(seconds / 3600))}:${part(Math.floor((seconds % 3600) / 60))}:${part(seconds % 60)}`;
}

export function Debrief({ dossier, session, stats, onLocker, onNewDay }: DebriefProps) {
  const total = totalKilotons(session);
  const rank = rankFor(total, maxKilotons(dossier.protocol, dossier.questions.length));
  const counted = useCountUp(total, 200, 1100);
  const now = new Date(useNow(1000));
  const [notice, setNotice] = useState("");
  const [manualCopy, setManualCopy] = useState<string | null>(null);

  const tomorrow = dateFromKey(dossier.dateKey);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextDesk = deskForWeekday(tomorrow.getDay());
  const unlocked = dateKeyOf(now) !== dossier.dateKey;

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(id);
  }, [notice]);

  async function share() {
    const text = shareText(dossier, session, window.location.origin);
    try {
      if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setNotice("Copied. Paste it somewhere they are watching.");
    } catch (error) {
      // Closing the share sheet is a decision, not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setManualCopy(text);
    }
  }

  return (
    <>
      <header className="debrief__head">
        <h1 className="label rise">Debrief: total yield</h1>
        <p className="debrief__total rise" style={cssVars({ "--i": 1 })}>
          {numberFormat.format(counted)}
          <span className="debrief__unit">kt</span>
        </p>
        <div className="stamp-wrap" style={cssVars({ "--stamp-delay": "1300ms" })}>
          <p className="stamp stamp--rank">
            <span className="visually-hidden">Clearance: </span>
            {rank.name}
          </p>
        </div>
        <p className="finding__verdict rise" style={cssVars({ "--i": 15 })}>
          {rank.remark}
        </p>
      </header>

      <ol className="rounds rise" style={cssVars({ "--i": 3 })}>
        {session.results.map((result, index) => {
          const question = dossier.questions[index];
          const answer = question?.answers.find((candidate) => candidate.id === result.answerId);
          return (
            <li key={result.questionId} className="rounds__row" data-tier={result.outcome}>
              <OutcomeIcon className="rounds__icon" outcome={result.outcome} size={24} />
              <p className="rounds__answer">
                {answer?.text ?? outcomeName(result.outcome)}
                <span className="rounds__prompt">{question?.prompt}</span>
              </p>
              <p className="data">{formatYield(result.kilotons)}</p>
            </li>
          );
        })}
      </ol>

      <dl className="stats rise" style={cssVars({ "--i": 4 })}>
        <div>
          <dt className="label">Played</dt>
          <dd>{stats.played}</dd>
        </div>
        <div>
          <dt className="label">Streak</dt>
          <dd>{stats.streak}</dd>
        </div>
        <div>
          <dt className="label">Best streak</dt>
          <dd>{stats.bestStreak}</dd>
        </div>
        <div>
          <dt className="label">Truth nukes</dt>
          <dd>{stats.nukes}</dd>
        </div>
      </dl>

      <section className="upnext box rise" style={cssVars({ "--i": 5 })}>
        <h2 className="box__tab label">{unlocked ? "Now open" : "Tomorrow"}</h2>
        {unlocked ? (
          <>
            <p className="lead">A new dossier is on the desk.</p>
            <button type="button" className="button button--outline" onClick={onNewDay}>
              Open today&rsquo;s dossier
              <ArrowIcon />
            </button>
          </>
        ) : (
          <>
            <p className="facts__value">{nextDesk.name}</p>
            <p className="facts__note">{nextDesk.brief}</p>
            <p className="upnext__clock" role="timer">
              <span className="visually-hidden">Opens in </span>
              {clock(msUntilNextDossier(now))}
            </p>
          </>
        )}
      </section>

      {manualCopy !== null ? (
        <label className="manual-copy">
          <span className="label">Copying was blocked. Select this and copy it by hand:</span>
          <textarea readOnly rows={4} value={manualCopy} onFocus={(event) => event.target.select()} autoFocus />
        </label>
      ) : null}

      <div className="actions">
        <p className="toast data" role="status">
          {notice}
        </p>
        <button type="button" className="button button--wide" onClick={share}>
          <ShareIcon />
          Share your clearance
        </button>
        <button type="button" className="link-button" onClick={onLocker}>
          Open the evidence locker
        </button>
      </div>
    </>
  );
}
