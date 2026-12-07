import { useCallback, useEffect, useState } from "react";
import { sfx } from "./audio/sfx";
import { BRAND } from "./brand";
import { QUESTION_BANK, THEORY_COUNT } from "./content/bank";
import { dateFromKey, dateKeyOf, dossierFor, type Dossier } from "./game/daily";
import { formatYield } from "./game/scoring";
import { advance, restore, roundIndex, totalKilotons, type Action, type Session } from "./game/session";
import { loadSave, statsFrom, storeSave, withSession, type SaveFile, type Settings } from "./game/storage";
import { outcomeName } from "./game/tiers";
import { Briefing } from "./ui/Briefing";
import { Debrief } from "./ui/Debrief";
import { Dialog } from "./ui/Dialog";
import { HowTo } from "./ui/HowTo";
import { HatIcon, HelpIcon, LockerIcon, SoundIcon } from "./ui/Icons";
import { Locker } from "./ui/Locker";
import { Reveal } from "./ui/Reveal";
import { Round } from "./ui/Round";

interface State {
  readonly dossier: Dossier;
  readonly session: Session;
  readonly save: SaveFile;
}

/** Deals the dossier for `now` and picks up the player's run at it, if they have one. */
function openDay(save: SaveFile, now: Date): State {
  const dossier = dossierFor(now, QUESTION_BANK);
  const session = restore(save.sessions[dossier.dateKey], dossier, now.getTime());
  return { dossier, session, save: session.phase.kind === "briefing" ? save : withSession(save, session) };
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** How long a screen takes to leave before the next one arrives. Matches the transition on .screen. */
const EXIT_MS = 150;

/** Screens are keyed so that each question, and each reveal, is a fresh arrival. */
function screenKeyOf({ session }: State): string {
  const { kind } = session.phase;
  return kind === "asking" || kind === "revealed" ? `${kind}-${roundIndex(session)}` : kind;
}

/** What a screen reader should hear when the game moves on by itself. */
function announcementFor({ dossier, session }: State): string {
  const { phase, results } = session;
  if (phase.kind === "revealed") {
    const result = results[results.length - 1];
    const question = dossier.questions[results.length - 1];
    if (!result || !question) return "";
    const answer = question.answers.find((candidate) => candidate.id === result.answerId);
    return `${outcomeName(result.outcome)}. ${answer ? `${answer.text}. ` : ""}${formatYield(result.kilotons)}.`;
  }
  if (phase.kind === "debrief") return `Dossier complete. Total yield ${formatYield(totalKilotons(session))}.`;
  return "";
}

export function App() {
  const [state, setState] = useState(() => openDay(loadSave(), new Date()));
  const [dialog, setDialog] = useState<"howto" | "locker" | null>(null);
  const [jolt, setJolt] = useState(false);

  // The game state moves on at once, but the screen showing it gets a moment
  // to leave first. `held` is the state that outgoing screen was drawn from.
  const [held, setHeld] = useState(state);
  const leaving = screenKeyOf(held) !== screenKeyOf(state);
  if (!leaving && held !== state) setHeld(state);
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => {
      window.scrollTo(0, 0);
      setHeld(state);
    }, EXIT_MS);
    return () => window.clearTimeout(id);
  }, [leaving, state]);

  const { save } = state;
  const { settings } = save;
  const { dossier, session } = leaving ? held : state;
  const { phase } = session;

  useEffect(() => storeSave(save), [save]);

  useEffect(() => {
    sfx.setEnabled(settings.sound);
  }, [settings.sound]);

  // Browsers hold audio back until the first tap or key press. Any one will do.
  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const startDay = useCallback(() => {
    setState((current) => openDay(current.save, new Date()));
  }, []);

  // A briefing left open past midnight quietly becomes the new day's briefing.
  useEffect(() => {
    if (phase.kind !== "briefing") return;
    const check = () => {
      if (dateKeyOf(new Date()) !== dossier.dateKey) startDay();
    };
    const id = window.setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [phase.kind, dossier.dateKey, startDay]);

  const act = useCallback((action: Action) => {
    setState((current) => {
      const next = advance(current.session, action, current.dossier);
      return next === current.session ? current : { ...current, session: next, save: withSession(current.save, next) };
    });
  }, []);

  const setSettings = useCallback((next: Settings) => {
    setState((current) => ({ ...current, save: { ...current.save, settings: next } }));
  }, []);

  const onImpact = useCallback(() => setJolt(true), []);

  const stats = statsFrom(save, dateKeyOf(new Date()));
  const theoriesFound = Object.values(save.found).reduce((sum, ids) => sum + ids.length, 0);
  const index = roundIndex(session);
  const question = dossier.questions[index];
  const result = session.results[index];

  let screen;
  if (phase.kind === "briefing") {
    screen = (
      <Briefing
        dossier={dossier}
        stats={stats}
        theoriesFound={theoriesFound}
        theoriesOnFile={THEORY_COUNT}
        onOpen={() => act({ type: "open", now: Date.now(), timed: settings.timer })}
        onHowTo={() => setDialog("howto")}
      />
    );
  } else if (phase.kind === "asking" && question) {
    screen = (
      <Round
        dossier={dossier}
        session={session}
        question={question}
        deadline={phase.deadline}
        misses={phase.misses}
        onAnswer={(answerId) => act({ type: "answer", answerId })}
        onMiss={() => act({ type: "miss" })}
        onRedact={() => act({ type: "redact" })}
      />
    );
  } else if (phase.kind === "revealed" && question && result) {
    screen = (
      <Reveal
        dossier={dossier}
        session={session}
        question={question}
        result={result}
        onNext={() => act({ type: "next", now: Date.now(), timed: settings.timer })}
        onImpact={onImpact}
      />
    );
  } else {
    screen = (
      <Debrief
        dossier={dossier}
        session={session}
        stats={stats}
        onLocker={() => setDialog("locker")}
        onNewDay={startDay}
      />
    );
  }

  return (
    <div className="desk">
      <div
        className="sheet"
        data-jolt={jolt}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setJolt(false);
        }}
      >
        <header>
          <div className="letterhead">
            <p className="wordmark">
              <HatIcon size={30} />
              {BRAND.name}
            </p>
            <nav className="tools" aria-label="Game">
              <button type="button" className="icon-button" onClick={() => setDialog("howto")} aria-label="How to play">
                <HelpIcon />
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={() => setDialog("locker")}
                aria-label="Evidence locker"
              >
                <LockerIcon />
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSettings({ ...settings, sound: !settings.sound })}
                aria-label="Sound effects"
                aria-pressed={settings.sound}
              >
                <SoundIcon on={settings.sound} />
              </button>
            </nav>
          </div>
          <p className="filing label">
            <span>
              Dossier № {dossier.number} · {dossier.desk.name}
            </span>
            <span>{dateFormat.format(dateFromKey(dossier.dateKey))}</span>
          </p>
        </header>

        <main key={screenKeyOf(leaving ? held : state)} className="screen" data-leaving={leaving}>
          {screen}
        </main>

        <footer className="fineprint">
          {BRAND.name} is satire. No theory in these files is endorsed by the bureau, the lizards, or the lizards who
          run the bureau.
        </footer>

        <p className="visually-hidden" role="status">
          {leaving ? "" : announcementFor(state)}
        </p>
      </div>

      <Dialog open={dialog === "howto"} title="How to play" onClose={() => setDialog(null)}>
        <HowTo settings={settings} onSettings={setSettings} />
      </Dialog>
      <Dialog open={dialog === "locker"} title="Evidence locker" onClose={() => setDialog(null)}>
        <Locker found={save.found} total={theoriesFound} />
      </Dialog>
    </div>
  );
}
