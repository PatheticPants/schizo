import type { Settings } from "../game/storage";

interface HowToProps {
  readonly settings: Settings;
  readonly onSettings: (settings: Settings) => void;
}

export function HowTo({ settings, onSettings }: HowToProps) {
  return (
    <>
      <ol className="steps body">
        <li>
          <p>
            Every day one desk opens a dossier of five questions. The desk changes daily, and some days the rules do
            too.
          </p>
        </li>
        <li>
          <p>
            Type an answer before the fuse burns down. Spelling is forgiven, and an answer we do not have on file can
            be swapped for another while the fuse lasts.
          </p>
        </li>
        <li>
          <p>
            The official story scores <strong>Sheep</strong>: nothing. Any theory scores, and the fewer free thinkers
            who share it, the bigger the yield, from <strong>Open Minded</strong> up to a <strong>Truth Nuke</strong>.
          </p>
        </li>
        <li>
          <p>
            Every theory you uncover is kept in your evidence locker. Come back tomorrow to keep the streak and fill
            the next drawer.
          </p>
        </li>
      </ol>

      <div className="dialog__group">
        <label className="switch">
          <span className="switch__name">Burning fuse</span>
          <span className="switch__note">Turn it off to answer at your own pace. Applies from the next question.</span>
          <input
            type="checkbox"
            checked={settings.timer}
            onChange={(event) => onSettings({ ...settings, timer: event.target.checked })}
          />
        </label>
        <label className="switch">
          <span className="switch__name">Sound effects</span>
          <span className="switch__note">Typewriter, rubber stamps and the occasional siren.</span>
          <input
            type="checkbox"
            checked={settings.sound}
            onChange={(event) => onSettings({ ...settings, sound: event.target.checked })}
          />
        </label>
      </div>

      <p className="fineprint">
        Tinfoil is satire. Nothing in these files is true, with the possible exception of the official stories. The
        percentages are the bureau&rsquo;s own estimates of how popular each theory is, not a survey.
      </p>
    </>
  );
}
