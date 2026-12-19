# Lumina Piano vertical video production

## Next session on Mac

The first tutorial is **in the pool** by Kensuke Ushio. Use [the exact recording at 2:05](https://www.youtube.com/watch?v=rJgNgZRCi6s&t=125s). Check 2:05–2:25 first and extend to a natural phrase ending. The user rejected both prior melodies. The previous session could not play this recording. The correct passage has **not** been verified. No reference audio is stored in the repository.

1. Follow [Mac setup](MAC-TESTING.md). Confirm the app launches, then reproduce the Ember proof below.
2. Listen to the linked passage or ask for a short attachment if playback is unavailable. Check the pickup, rhythm, pitches and bass by ear. Compare a melody-only proof to the source before adding effects. Do not assume 2:05 in another recording or MIDI is the same passage.
3. Replace the rejected arrangement in `poolPerformance()` in `website/capture/render-hands.jsx` or use a verified local MIDI job. The existing pool renderer overrides Ember with a custom glass palette. Remove those overrides for the next proof. Start with stock Ember and change only one thing between comparisons.
4. Make one continuous 9:16 playthrough at 1080 × 1920 and 60 fps. Keep generated hands, readable names on the keys, and a large persistent “in the pool” above “EASY PIANO TUTORIAL”. No slow replay, practice prompts or letter strip. In `scripts/edit-elise.cjs` the pool label positions currently assume pitches 52–79; recompute them from the verified arrangement before rendering. Check both hands and labels against the keys.
5. Test the note angle with the keyboard fixed. Compare a dark background with one dimmed scenic still. Make a separate score version so the title and staff never cover each other. The user’s three Falling Note examples showed a receding note field, an illustrated keyboard with scenic background, and a synchronized grand staff with chords above falling notes. The screenshots are not in Git. Use Lumina assets and original treatments.
6. Confirm promotional music permissions and credits before posting. Check the final clip on a phone. Nothing has been posted.

### Reproduce the known-good visual test

The nine-second proof is **Chopin**, not the requested song. From the repository root, after installing root and website dependencies, run this in terminal one.

```sh
npx vite --config website/capture/vite.config.mjs --host 127.0.0.1 --port 5176 --strictPort
```

In terminal two at the same root, use the tracked MIDI. The following commands create local files under the ignored jobs folder. Use a fresh ID if you already have a job named ember-proof.

```sh
cp website/public/media/chopin-showcase-excerpt.mid website/capture/jobs/ember-proof.mid
echo '{"look":"Ember","angle":true,"score":true,"hands":true,"range":{"startSeconds":0,"endSeconds":9}}' > website/capture/jobs/ember-proof.json
LUMINA_CLIP=ember-proof npx electron scripts/capture-hero.cjs
FFMPEG=$(node -p "require('ffmpeg-static')")
"$FFMPEG" -i website/capture/output/clip-ember-proof.mp4 -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -c:a copy -movflags +faststart website/capture/output/Ember-Read-Along.mp4
open website/capture/output/Ember-Read-Along.mp4
```

Windows checks passed for the angled field and two-measure score with an active-measure underline. Native Mac export, custom JPG jobs and physical hardware still need testing. The current score export uses a single meter (4/4, 3/4 or 6/8) and sixteenth-note quantization. Proofread the notation, especially triplets. The angle is a visual projection of the note field. It is not a movable 3D camera.

## Weekly rhythm

Start with three videos a week and one finished spare. On Monday shortlist five requests using comments and saved song ideas. Choose three with a recognizable passage and usable music rights. On Tuesday verify and arrange them. On Wednesday review short proofs on a phone, then render the approved clips. Schedule one each on Thursday, Saturday and Monday. Keep an unpublished spare for a failed render or a rights question.

## Approve the music first

1. Record the exact artist, recording link and start and end times. Record the source of the score or MIDI and any permissions and credits. Keep recordings and private arrangements local.
2. Listen to that specific performance. Mark the pickup, first eight melody notes, bass changes and cadence. Use a 12–30 second phrase that starts with the recognizable part. A full performance is a separate format.
3. Import the MIDI or enter the notes. Check the unaccompanied melody against the recording at both ends. Preserve the rhythm, rests and contour if transposing. Simplify the bass before removing melody notes. If the reference is unavailable or the phrase is unclear, hold the song. Never label a guessed section as the chorus.
4. Export a short audio proof. Confirm that someone who knows the song recognizes it without the title. Then lock the MIDI for the audio, score, notes and hands.

## Keep three distinct formats

- **Performance** — Ember, black background, angled notes and hands. Let the impacts be the brightest point. No score.
- **Easy tutorial** — straight view, a tight keyboard crop, labels on keys only and generated hands. One uninterrupted pass. Keep the song and EASY PIANO TUTORIAL in a fixed upper band during editing.
- **Read along** — two measures of sheet music above the keys. Use a restrained backdrop and keep text out of the staff. The underline follows the current measure. Check accidentals, rests and chord names against the arrangement. For an unsupported meter, turn the overlay off. Keep metadata in the post caption.

Use a saved style unchanged for the first proof. Try a second background only if the keys remain easy to see. Use an original or cleared still. Avoid switching looks mid-phrase.

## Reproduce a clip on a Mac

Follow MAC-TESTING.md for setup and the local capture server. The desktop app also has Angled falling notes and Include sheet music under Export → Video format. The following batch workflow uses the real renderer with a guest profile and includes the Lumina mark.

Create a matching pair in the ignored website/capture/jobs folder, for example sunrise.mid and sunrise.json. For an optional still, supply sunrise.jpg and set background to true. Times refer to the imported MIDI. Omit range for a full performance.

```json
{
  "look": "Ember",
  "angle": true,
  "hands": true,
  "score": true,
  "keys": false,
  "background": false,
  "range": {"startSeconds": 0, "endSeconds": 9}
}
```

From the repository root run `LUMINA_CLIP=sunrise npx electron scripts/capture-hero.cjs`. Run jobs one at a time. Output is website/capture/output/clip-sunrise.mp4. Reusing an ID replaces its render. For a queue use `for id in sunrise nocturne prelude; do LUMINA_CLIP=$id npx electron scripts/capture-hero.cjs || break; done`. Only use IDs with letters a–z, digits or hyphens. Keep the server on loopback and stop it when done.

## Review and publish

- Check the first note, hardest chord, page turn and last release at phone size. Look for drifting hands, repeated frames, flicker, clipped notes and illegible labels. Disable the hands if their fingering teaches an incorrect movement.
- Verify 1080 × 1920 at 60 fps. Convert the intermediate VP9 file to H.264 with AAC for delivery. Check peak level and compare playback loudness with the previous post. Keep the bottom area clear of important text.
- Archive the MIDI, job settings, title, credits and final video together in private storage. Git excludes jobs and rendered video. Never post automatically.
- Log each platform separately after 24 hours and seven days. Compare average percentage watched, saves and shares per thousand views, profile visits and attributed downloads where available. Test one change per pair of comparable clips. Use the best-performing format for two slots next week and reserve one slot for an experiment.
