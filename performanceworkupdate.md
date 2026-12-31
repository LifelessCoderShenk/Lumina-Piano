# Performance work update

## Where to start

Watch [Carol of the Bells — cabin tutorial](Studio/Carol-Cabin.mp4). The [Studio guide](Studio/README.md) explains how to open the local editor. The [saved settings](Studio/Carol-Cabin.json), [timed MIDI](Studio/Carol-Guide.mid) and [render script](Studio/render-carol.cjs) reproduce the arrangement and scene without the original Mac's take library. The reviewed MP4 uses the audio from [the first guided cut](Studio/Carol-Guide.mp4). A new render synthesizes the same MIDI again.

## What changed

- Set up the Apple Silicon development environment with Node 22. Fixed the project validator so layered particles survive reopening. All 874 desktop tests passed at that stage, including round trips for the eight built-in looks. The fix shipped in [Mac Preview 4](https://github.com/LifelessCoderShenk/Lumina-Piano/releases/tag/mac-preview-4). Both Mac builds passed startup checks and the website's download buttons were updated.
- Built a local editor around the existing Lumina capture renderer. Each take stores its own MIDI, settings, artwork and preview. The operator can change the background, framing, note material, weather, particles, hands, sleeves, wrist band and text independently of the base look.
- Corrected the artwork crop for portrait exports. Encoding from the original WebM and WAV preserved all 648 frames of the first 10.8-second test. Check frame counts again after renderer changes.
- Kept the keyboard clean by moving white note names onto falling bars. The Christmas take uses Ember, 118 spark density, snow and red sleeves. The guide uses plain hand names and spaced pitches without plus signs.

## How the tutorial evolved

1. [Winter performance](Studio/Carol-of-the-Bells.mp4) tested the original forest artwork and hand shading.
2. [Keyboard labels](Studio/Carol-of-the-Bells-Tutorial.mp4) added a hook, animated snowfall and wrist-following cuffs.
3. [Falling labels](Studio/Carol-of-the-Bells-Falling-Notes.mp4) moved the letters off the keyboard and increased impact particles.
4. [Eight bars](Studio/Carol-8.mp4) simplified the arrangement to four bars of right hand alone and four bars with left-hand chords.
5. [Guided version](Studio/Carol-Guide.mp4) added a two-second lead-in. The first note lands at 2 seconds. The left hand enters around 6.62 seconds.
6. [Cabin version](Studio/Carol-Cabin.mp4) simplified the captions and uses a real photograph. It preserves the guided version's audio.

The arrangement uses the Shchedryk motif by Mykola Leontovych in 3/4 at 156 BPM. Play B♭ A B♭ G each bar. Keep that going through bars 5–8 and play one left-hand chord per bar, in order G B♭ D, G B♭ E♭, G C E♭, G B♭ D. The chord captions follow the notes in playing order.

## Art direction and credits

Use sourced artwork with clear permissions for future performances. The final background is [Birk Enwald's photograph of Sun Peaks, Canada](https://unsplash.com/photos/nbMy5UrrJcQ), under the [Unsplash License](https://unsplash.com/license). The portrait treatment crops, softens and brightens the photograph. Falling Note's [Jingle Bell Rock](https://www.youtube.com/shorts/HRVVpb0_ErE) informed the background treatment. No footage from that Short is included. Inter is bundled with its [font license](Studio/Inter-license.txt).

## Next session

The Carol guide is timed specifically to this MIDI. For other songs, derive cues from their own notes and tempo map. The local Vite integration depends on source text in the renderer and export engine. Check it after upstream changes. Review motion, timing, permissions and credits before posting. Studio does not post automatically.

Physical MIDI, camera and microphone acceptance tests remain open. Simulated recording and denial recovery passed. Live sign-in was blocked by the account service hostname during testing. Mac previews remain unsigned by Developer ID and unnotarized. Studio is separate from the downloadable app and website.

## Daily Shorts in the desktop app

Aim for one or two finished clips each day. Open a MIDI in Create, choose Export Video and set 9:16. Pick a short range, then open **Shorts · Hook and MIDI tutorial**. The optional hook lasts two seconds and does not delay playback. Check the timed list before exporting. For the original tutorial, use Studio/Carol-Guide.mid with Auto and “Can you play this?” as the hook.

For two cuts from one project, choose the first MP4 path, click **Queue this cut and prepare another**, then choose a second path and update the range and captions. Start Export runs both sequentially. Each cut keeps its range, captions, audio toggle and quality. All cuts use the final visual settings and track mix. Closing the dialog clears the queue. Check both files before posting.

Hand assignment uses fingering, track names and finally a middle C split. Auto favors melody and switches to left-hand chords. Check crossing hands and dense passages manually. Hand selection only changes captions. Captions use flat spellings. No automatic publishing.
