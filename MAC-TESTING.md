# Lumina Piano on macOS

**Resume here** — [In the Pool and vertical video production](CONTENT-PLAN.md#next-session-on-mac). Run the setup below first on a new Mac.

Use the repository root for the desktop app. Install Git and Node.js 22. Use a native terminal on Apple Silicon so Electron and FFmpeg match the Mac's architecture. Keep the folder on a local disk and leave room for video exports. Never copy node_modules or Windows builds between machines.

## First checkout

```sh
git clone https://github.com/LifelessCoderShenk/Lumina-Piano.git
cd Lumina-Piano
npm ci
npm run typecheck:app
npm run dev
```

If the project already exists, save local changes first, then run `git switch main`, `git pull --ff-only` and `npm ci`. If npm reports a missing native build tool, install the Apple command line developer tools with `xcode-select --install`.

## Verify the app

Quit the development app before packaging. The smoke test launches a muted app with a temporary profile.

```sh
npx vitest run src electron --maxWorkers=4
npm run build
APP="out/Lumina Piano-darwin-$(node -p 'process.arch')/Lumina Piano.app"
"$APP/Contents/Resources/ffmpeg" -version
node scripts/mac-package-smoke.mjs "$APP"
open "$APP"
```

- Import `website/capture/fur-elise.mid`. Try Ember and Liquid Glass, then toggle Settings → Lighting → Follow musical dynamics. Seek backwards and check key illumination resets.
- Export a 9:16 clip at 1080p60. Check Fit played keys and the space below the keyboard. Verify sound, key alignment, sharp labels and the guest watermark. Sign in on the Mac and confirm that the signed-in export has no watermark.
- Export the full piece with piano room sound on. Check the final chord decays, then reopen the MP4 in QuickTime. Check one export over 150 MB to exercise the binary save path.
- Verify MIDI sustain and repeated notes, camera and microphone permissions, recording sync, and project reopening on real hardware when available.
- These are local test builds. The macOS preview workflow publishes a prerelease when dispatched. Local testing does not require publishing or notarization.

## Recreate the 9:16 performance

Run `npm ci` inside website as well for its dependencies. From the repository root, start this local-only capture server in one terminal.

```sh
npx vite --config website/capture/vite.config.mjs --host 127.0.0.1 --port 5176 --strictPort
```

In another terminal at the repository root, run the jobs sequentially. The capture app is muted and uses a fresh guest profile. The edit needs an FFmpeg build with the ass filter. The Mac can substitute fonts for Segoe UI and Georgia. Check label placement before posting.

```sh
LUMINA_PLAYTHROUGH=elise npx electron scripts/capture-hero.cjs
node scripts/edit-elise.cjs
open website/capture/output/Fur-Elise-Playthrough.mp4
```

For the earlier three-pass practice videos use `LUMINA_LESSON=joy npx electron scripts/capture-hero.cjs` followed by `node scripts/edit-lessons.cjs joy`. Other lesson IDs are elise and bells. Generated output is local and ignored by Git. Credits for the performance are in `website/capture/Fur-Elise-credits.txt`.

## Website

From the repository root run `cd website`, `npm ci` and `npm run dev`. Refer to `.env.example` for local settings. Retrieve values from the authorized project provider on the Mac. Private credentials, database backups and sign-in sessions are not part of the handoff.
