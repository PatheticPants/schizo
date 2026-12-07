# Tinfoil

A daily browser trivia game that rewards the most obscure conspiracy lore.

![The briefing, a question, a Truth Nuke reveal and the debrief](docs/screens.jpg)

Five questions a day. Each has one official answer and a handful of theories. Give the official story and you score
**Sheep**: nothing. Give a theory and you score more the fewer "free thinkers" share it, from **Open Minded** for the
popular ones up to a **Truth Nuke** for the theory almost nobody says.

It is satire. Nothing in the question files is true, with the possible exception of the official stories.

## How scoring works

Every theory carries a share: the percentage of people who rejected the official story and gave that theory instead.
A question's shares add up to 100. The share decides the tier.

| Tier | Share of free thinkers | Yield |
| --- | --- | --- |
| Truth Nuke | 5% or fewer | 1,000 kt |
| Galaxy Brain | 10% or fewer | 700 kt |
| Rabbit Hole | 18% or fewer | 450 kt |
| Wide Awake | 30% or fewer | 250 kt |
| Open Minded | anything more popular | 100 kt |
| Sheep | the official story | 0 kt |

Running out of time, or pleading the Fifth, files nothing and scores "Redacted". The shares are editorial estimates
written with the questions, not survey data.

## What keeps it fresh

- **Seven desks.** Each weekday belongs to a topic: The Classics, Suspicious Skies, Cryptid Affairs, The Deep State
  Desk, Ancient Mysteries, Celebrity Clone Division and Glitches in the Matrix.
- **Protocols.** Some days change the rules: Short Fuse (15 seconds instead of 25, every yield ×1.5) or Last Word (the final
  answer counts double).
- **No repeats.** A desk deals its questions five at a time and reshuffles only when it runs out.
- **The evidence locker.** Every theory a player uncovers is kept, so there is a collection to complete.
- **Streaks, ranks and a spoiler-free share card.**

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev        # play at http://localhost:5173
npm test           # game rules, answer matching, content checks, palette contrast
npm run build      # type-check, then build to ./dist
```

## Where things live

```
src/game/       The rules, with no UI: tiers, scoring, answer matching, daily rotation, saving
src/content/    Desks and the question bank, one file per desk
src/ui/         React screens: briefing, question, reveal, debrief, dialogs
src/styles/     Design tokens, base styles and components
src/audio/      Sound board
public/sfx/     Sound effects, generated with ElevenLabs
```

The whole game is one pure function, `advance(session, action, dossier)` in `src/game/session.ts`. The UI only
dispatches actions and draws the result. Progress is saved in the browser's localStorage. There is no server.

## Adding questions

Add to the desk's file in `src/content/questions/`:

```ts
question("cryptids", "loch-ness", "What is the Loch Ness Monster?", [
  official("A log", ["driftwood", "a wave"], "The lore line shown after the reveal."),
  theory("A plesiosaur", 48, ["dinosaur"], "…"),
  theory("A giant eel", 5, ["eel"], "…"),
]);
```

`npm test` checks every question: exactly one official answer, shares that add up to 100, at least one Open Minded
theory and one Truth Nuke, and no phrasing claimed by two answers.

## Renaming the game

The name lives in `src/brand.ts`. The page title and description are in `index.html`, and the deployed hostname is in
`wrangler.jsonc`.

## Deploy

The site is static and deploys to Cloudflare Workers:

```sh
npm run deploy
```

This builds the game and runs `wrangler deploy`, which serves `./dist` at the custom domain set in `wrangler.jsonc`.

## Credits

Typefaces: Big Shoulders Display, Newsreader and IBM Plex Mono, all under the SIL Open Font License. Sound effects
generated with ElevenLabs.
