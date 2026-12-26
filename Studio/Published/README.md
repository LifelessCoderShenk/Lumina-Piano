# Lumina Piano Shorts

These are the published edits from the [Lumina Piano channel](https://www.youtube.com/@LuminaPianoApp/shorts). YouTube transcodes uploads, so keep original project files and masters separately.

| Short | YouTube ID |
| --- | --- |
| [Carol of the Bells](https://www.youtube.com/shorts/6EeTTk0oWIo) | 6EeTTk0oWIo |
| [All I Want for Christmas Is You](https://www.youtube.com/shorts/llDyiPMRJDE) | llDyiPMRJDE |
| [Easy Chopin Piano Tutorial](https://www.youtube.com/shorts/tsFaVOQahcM) | tsFaVOQahcM |

Run `./Studio/Published/download.sh` with yt-dlp, Node and the root npm dependencies installed to recover missing copies. The script prefers H.264 video and AAC audio, uses the project FFmpeg and skips existing files. Check the archive with `cd Studio/Published && shasum -a 256 -c SHA256SUMS.txt`.
