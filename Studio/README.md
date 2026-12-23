# Lumina Performance Studio

Double-click Open Lumina Studio.command in Finder. Leave Terminal open while editing or rendering. If already running, visit http://127.0.0.1:5176/Studio/ on this Mac. Stop with Control-C in that terminal. Use one render at a time and close other Lumina capture servers first.

Without an imported MIDI the short Carol of the Bells arrangement plays. Import another MIDI to change the song. The song name doubles as the video title. The default clip is 10.8 seconds. The MIDI and the image you choose stay local. Credit the artwork and check usage rights before sharing.

Choose any existing look. Use a local JPG, PNG or WebP and adjust the crop. Set animated weather to snow, rain, petals or none. Particle count adjusts the weather separately from piano impacts. Choosing Base look restores the original background. The artwork pane previews the opening text and crop. Render to check the actual note field and hands. Hand color tints the full mesh and illustrated shading changes its highlights.

Under Hands & keyboard, switch Falling note names and Keyboard names independently and choose flats or sharps. Set sleeve and cuff colors independently. The gold wrist band is optional and follows the sleeves. Under Hook & title, edit the opening question, duration and subtitle. Clear the hook to show the title throughout. Choose Bold outline, Box or Classic and adjust size, position and color. Disable Show text on video for an instrumental take.

Select Save take to store a draft or Render preview to create a new take and MP4. Open a take from Saved takes to restore it, even if its file pickers look empty. Re-rendering creates another folder. The Library contains the MIDI, background, settings and rendered file for each take. A take with imported art stores the original file as artwork. The request limit is 32 MB including base64 and the processed artwork. Use short sections first. Browser export can drop frames. Review timing, fingering and the watermark before publishing.

Studio runs locally. The source, example assets and six reviewed videos are tracked. Library and Diagnostics stay on your Mac. Back up your own takes separately. On a new checkout, install Node 22 and run `npm ci` in both the repository root and website. Run `node Studio/server.mjs` from the root. With Studio open, run `node Studio/render-carol.cjs` in a second terminal to recreate the cabin tutorial. See [the session notes](../performanceworkupdate.md) for credits and limitations.
