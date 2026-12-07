# Sound effects

Every clip here was generated with ElevenLabs sound effects (`eleven_text_to_sound_v3`) and is played by
`src/audio/sfx.ts`. The game looks for `<name>.mp3` and stays silent for any clip that is missing, so sounds can be
added, swapped or removed one file at a time.

Alternate takes of each sound are in the ElevenLabs flow "Tinfoil game sound effects". To swap one, download the
take you prefer and save it over the file here. Loudness and leading silence are evened out when the clip loads, so
no editing is needed. Mix levels live in the `SOUNDS` table in `src/audio/sfx.ts`.

| File | Plays when | Prompt |
| --- | --- | --- |
| `key.mp3` | Each character typed | Single typewriter key strike, crisp mechanical clack, close-mic |
| `carriage.mp3` | An answer is filed | Typewriter carriage return, bright bell ding then a quick zip slide |
| `reject.mp3` | An answer is not on file | Short low muffled buzzer, old intercom error tone |
| `paper.mp3` | A question appears | Sheet of paper pulled quickly out of a folder, soft swish |
| `fuse.mp3` | While the fuse burns (looped) | Burning fuse hissing and crackling with sparks, steady, close-mic |
| `stamp.mp3` | The tier stamp lands | Heavy rubber stamp slammed onto paper on a wooden desk, deep solid thud, close-mic |
| `sheep.mp3` | Sheep | Single sheep bleat, one clear baa, close-mic, dry |
| `bell.mp3` | Open Minded | Single hotel desk call bell ding, bright and clean, short ring-out |
| `alarm.mp3` | Wide Awake | Vintage wind-up alarm clock ringing, one short metallic burst |
| `whistle.mp3` | Rabbit Hole | Slide whistle descending quickly, cartoon fall |
| `theremin.mp3` | Galaxy Brain | Eerie theremin rising wobble, 1950s science fiction, short |
| `nuke.mp3` | Truth Nuke, on impact | Massive explosion, deep sub-bass boom with a long rolling rumble tail |
| `siren.mp3` | Truth Nuke, after impact | Vintage hand-crank air raid siren winding up, rising wail, distant |
| `redact.mp3` | Redacted | Thick felt marker dragged quickly across paper, one squeaky stroke |
