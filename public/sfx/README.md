# Sound effects

Every clip here was generated with ElevenLabs sound effects (`eleven_text_to_sound_v3`) and is played by
`src/audio/sfx.ts`. The game looks for `<name>.mp3` and stays silent for any clip that is missing, so sounds can be
added, swapped or removed one file at a time.

Alternate takes of each sound are in the ElevenLabs flow "Tinfoil game sound effects". To swap one, download the
take you prefer and save it over the file here. Loudness and leading silence are evened out when the clip loads, so
no editing is needed. Mix levels live in the `SOUNDS` table in `src/audio/sfx.ts`.

| File | Plays when | What it is |
| --- | --- | --- |
| `key.mp3` | Each character typed | One typewriter key strike |
| `carriage.mp3` | An answer is filed | Typewriter carriage return with its bell |
| `reject.mp3` | An answer is not on file | A dull mechanical clunk |
| `paper.mp3` | A question appears | A sheet of paper sliding onto a desk |
| `fuse.mp3` | While the fuse burns (looped) | A fuse hissing and crackling |
| `stamp.mp3` | The tier stamp lands | A heavy rubber stamp hitting paper |
| `sheep.mp3` | Sheep | One sheep, unimpressed |
| `bell.mp3` | Open Minded | A small desk bell |
| `alarm.mp3` | Wide Awake | A wind-up alarm clock |
| `whistle.mp3` | Rabbit Hole | A slide whistle falling |
| `theremin.mp3` | Galaxy Brain | An eerie theremin swell |
| `nuke.mp3` | Truth Nuke, on impact | A deep, distant explosion |
| `siren.mp3` | Truth Nuke, after impact | An air-raid siren winding up |
| `redact.mp3` | Redacted | A thick marker dragged across paper |
