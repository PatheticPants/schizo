import { useEffect, useRef, useState, type FormEvent } from "react";
import { sfx } from "../audio/sfx";
import type { Dossier } from "../game/daily";
import { normalize, suggest } from "../game/match";
import { LEAD_IN_MS, type Session } from "../game/session";
import type { Question } from "../game/types";
import { Fuse } from "./Fuse";
import { Tracker } from "./Tracker";
import { cssVars } from "./hooks";

interface RoundProps {
  readonly dossier: Dossier;
  readonly session: Session;
  readonly question: Question;
  readonly deadline: number | null;
  readonly misses: number;
  readonly onAnswer: (answerId: string) => void;
  readonly onMiss: () => void;
  readonly onRedact: () => void;
}

const SHAKE: Keyframe[] = [
  { translate: "0" },
  { translate: "-6px 0" },
  { translate: "5px 0" },
  { translate: "-3px 0" },
  { translate: "2px 0" },
  { translate: "0" },
];

export function Round({ dossier, session, question, deadline, misses, onAnswer, onMiss, onRedact }: RoundProps) {
  const [value, setValue] = useState("");
  const [refused, setRefused] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);

  // The fuse callbacks need the latest text without restarting the timer on every keystroke.
  const latest = useRef({ value, onAnswer, onRedact });
  useEffect(() => {
    latest.current = { value, onAnswer, onRedact };
  });

  useEffect(() => {
    sfx.play("paper");
  }, []);

  // When the fuse burns out, whatever is in the typewriter is what gets filed,
  // read exactly as the "Files as" preview and the File it button read it.
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setTimeout(() => {
      const { value, onAnswer, onRedact } = latest.current;
      const answer = suggest(question, value);
      if (answer) onAnswer(answer.id);
      else onRedact();
    }, Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
  }, [deadline, question]);

  // The hiss starts with the burn. Clips may still be loading on the first question, so keep trying.
  useEffect(() => {
    if (deadline === null) return;
    let stop: (() => void) | null = null;
    const burnStart = deadline - dossier.protocol.seconds * 1000;
    const attempt = () => {
      if (!stop && Date.now() >= burnStart) stop = sfx.loop("fuse", 0.4);
    };
    const id = window.setInterval(attempt, 200);
    return () => {
      window.clearInterval(id);
      stop?.();
    };
  }, [deadline, dossier.protocol.seconds]);

  const offered = suggest(question, value);
  const completes = offered !== null && normalize(offered.text) !== normalize(value);

  function type(next: string) {
    if (next.length > value.length) sfx.play("key", { rate: 0.92 + Math.random() * 0.16 });
    setValue(next);
    setRefused(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim()) {
      inputRef.current?.focus();
      return;
    }
    if (offered) {
      sfx.play("carriage");
      onAnswer(offered.id);
      return;
    }
    sfx.play("reject");
    onMiss();
    setRefused(value.trim());
    inputRef.current?.select();
    if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      fieldRef.current?.animate(SHAKE, { duration: 320, easing: "ease-out" });
    }
  }

  const words = question.prompt.split(" ");

  return (
    <>
      <div className="rise">
        <Tracker dossier={dossier} session={session} />
      </div>

      <Fuse deadline={deadline} seconds={dossier.protocol.seconds} />

      <h1 className="question question--fresh">
        {words.map((word, index) => (
          <span key={index} className="question__word" style={cssVars({ "--i": index })}>
            {index < words.length - 1 ? `${word} ` : word}
          </span>
        ))}
      </h1>

      <form
        className="answer rise"
        style={cssVars({ "--i": Math.round(LEAD_IN_MS / 300) })}
        onSubmit={submit}
        autoComplete="off"
      >
        <div className="answer__field box" ref={fieldRef}>
          <label className="box__tab label" htmlFor="answer">
            Your answer
          </label>
          <input
            ref={inputRef}
            id="answer"
            className="answer__input"
            type="text"
            value={value}
            onChange={(event) => type(event.target.value)}
            placeholder="Type a theory"
            autoFocus
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={80}
            aria-describedby="answer-hint"
          />
          <button type="submit" className="button answer__submit">
            File it
          </button>
        </div>

        <div className="answer__foot">
          <p id="answer-hint" className="answer__hint" data-tone={refused ? "miss" : undefined}>
            {refused ? (
              <>Nothing on file for that. Try another{misses > 1 ? ` (${misses} refused)` : ""}.</>
            ) : completes ? (
              <>
                Files as <strong>{offered.text}</strong>
              </>
            ) : (
              <>Spelling is forgiven. Fence-sitting is not.</>
            )}
          </p>
          <button type="button" className="link-button" onClick={onRedact}>
            Plead the Fifth
          </button>
        </div>
      </form>
    </>
  );
}
