#!/bin/bash
# Run from any directory after installing yt-dlp and the root npm dependencies.
set -eu
cd "$(dirname "$0")"
failed=0
download_short() {
  yt-dlp --ignore-config --force-ipv4 --socket-timeout 15 --extractor-retries 2 --no-playlist --no-overwrites --no-progress \
    --js-runtimes node --ffmpeg-location "$PWD/../../node_modules/ffmpeg-static/ffmpeg" \
    -f 'bv[ext=mp4][vcodec^=avc1][height<=1920]+ba[ext=m4a]/b[ext=mp4]/bv[ext=mp4]+ba[ext=m4a]' \
    --merge-output-format mp4 -o "$1.%(ext)s" "https://www.youtube.com/watch?v=$2" || failed=1
}
download_short Carol-of-the-Bells 6EeTTk0oWIo
download_short All-I-Want-for-Christmas-Is-You llDyiPMRJDE
download_short Easy-Chopin tsFaVOQahcM
exit "$failed"
