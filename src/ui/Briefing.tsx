import type { Dossier } from "../game/daily";
import { formatYield, kilotonsFor } from "../game/scoring";
import type { Stats } from "../game/storage";
import { TIERS, type Tier } from "../game/tiers";
import { ArrowIcon, OutcomeIcon } from "./Icons";
import { cssVars } from "./hooks";

interface BriefingProps {
  readonly dossier: Dossier;
  readonly stats: Stats;
  readonly theoriesFound: number;
  readonly theoriesOnFile: number;
  readonly onOpen: () => void;
  readonly onHowTo: () => void;
}

function qualifier(tier: Tier): string {
  if (tier.id === "sheep") return "The official story";
  if (tier.id === "open") return "Where most free thinkers land";
  return `${tier.maxShare}% of free thinkers or fewer`;
}

const RAREST_FIRST = [...TIERS].reverse();

export function Briefing({ dossier, stats, theoriesFound, theoriesOnFile, onOpen, onHowTo }: BriefingProps) {
  const { desk, protocol, questions } = dossier;

  return (
    <>
      <header className="briefing__head">
        <p className="label rise">Today&rsquo;s desk</p>
        <h1 className="title rise" style={cssVars({ "--i": 1 })}>
          {desk.name}
        </h1>
        <p className="lead rise" style={cssVars({ "--i": 2 })}>
          {desk.brief}
        </p>
      </header>

      <dl className="facts rise" style={cssVars({ "--i": 3 })}>
        <div>
          <dt className="label">Today&rsquo;s rules</dt>
          <dd className="facts__value">{protocol.name}</dd>
          <dd className="facts__note">{protocol.brief}</dd>
        </div>
        <div>
          <dt className="label">Questions</dt>
          <dd className="facts__value">{questions.length}</dd>
        </div>
      </dl>

      <section className="ladder rise" style={cssVars({ "--i": 4 })}>
        <h2 className="label">How answers score: the rarer the theory, the bigger the yield</h2>
        <ol className="ladder__rows">
          {RAREST_FIRST.map((tier) => (
            <li key={tier.id} className="ladder__row" data-tier={tier.id}>
              <OutcomeIcon outcome={tier.id} size={24} />
              <p className="ladder__name">
                {tier.name}
                <span className="ladder__hint">{qualifier(tier)}</span>
              </p>
              <p className="ladder__yield data">{formatYield(kilotonsFor(tier.id, protocol, 0, questions.length))}</p>
            </li>
          ))}
        </ol>
      </section>

      {stats.played > 0 ? (
        <p className="career data rise" style={cssVars({ "--i": 5 })}>
          {stats.streak > 0 ? `${stats.streak}-day streak` : "Streak broken"} · {theoriesFound} of {theoriesOnFile}{" "}
          theories uncovered
        </p>
      ) : null}

      <div className="actions rise" style={cssVars({ "--i": 5 })}>
        <button type="button" className="button button--wide" onClick={onOpen}>
          Open the dossier
          <ArrowIcon />
        </button>
        {stats.played === 0 ? (
          <button type="button" className="link-button" onClick={onHowTo}>
            Read the rules first
          </button>
        ) : null}
      </div>
    </>
  );
}
