# Devcon Archive

Video archive of all Devcon editions @ [archive.devcon.org](https://archive.devcon.org/). Next.js, mostly static; data comes from devcon-api (`/events`, `/sessions`) and local playlists (`src/data/playlists/`).

## Getting started

```bash
pnpm install   # from the repo root
pnpm dev       # http://localhost:3000
```

## Data

Mostly a static site; the complexity is in how the data is generated, which is part of the AV/Pretalx pipeline ([docs/av/](../docs/av/)). Data lives in devcon-api, just like for the app, and is ingested via the running API:

- Events (`/events`, `/events/:id`): list of Devcon editions
- Sessions (`/sessions`, `/sessions/:slug`, `/sessions/:id/related`): talk/session records
- Playlists: served from `src/services/playlists.ts` (local data in `src/data/playlists/`)

To add extra or missing videos manually, add the session files to devcon-api directly. That's how it was done for Devconnect ARG.

## Videos on IPFS

Each video on IPFS is one directory, pinned as a single CID and stored in the session's `sources_ipfsHash`. The player opens `<cid>/master.m3u8` through the IPFS service worker. Without one, it plays the CID as a single file. Packages are made with `transcode.sh` (kept outside this repo).

**Naming.** The directory is named after the talk's 6-character Pretalx code, the session's `sourceId` (e.g. `KMRKHW`). Downloadable files start with the session slug (e.g. `sanctuary-together`). Input clips must be named `ID_vN_slug.mp4` or `ID-slug-WxH.mp4`.

```
KMRKHW/
  master.m3u8                            entry point for the player
  LICENSE.txt                            attribution + CC BY 4.0 legal code
  metadata.json                          talk info (title, speakers, event, ...) + file list
  <slug>_thumbnail.webp                  1280x720 thumbnail
  hls/{av1_1080p,av1_720p,av1_480p,h264_720p,h264_480p}.m3u8
                                         byte-range playlists into video/
  video/<slug>_{av1,h264}_<height>p.mp4  complete videos with audio, also downloads
  audio/<slug>_audio.{opus,mp3}          audio-only downloads
  subs/en.m3u8                           subtitle playlist
  subs/<slug>_subtitles_en.{vtt,srt}     VTT for the player, SRT for download
```

**Encoding.** AV1 (SVT-AV1, 10-bit) at 1080p, 720p and 480p with Opus 96k is the main set. H.264 (x264) at 720p and 480p with MP3 128k is the fallback for devices without AV1. MP3 is used instead of AAC because it's patent-free. Everything is 30 fps with 6 s segments. Each rendition is a single MP4 that serves both streaming and download.

**Metadata and thumbnail.** `metadata.json` describes the talk (title, description, speakers, event, date, room, type, track, tags, language, license) and lists every file, so the package makes sense without the Devcon API. It has no timestamps, so regenerating it doesn't change the CID. The thumbnail is the talk's title card from devcon.org (`/api/social/av/<ID>/`), scaled to 1280x720 WebP. If there's no title card, a representative frame from the video is used instead.

**Subtitles.** English subtitles are transcribed with **Microsoft MAI-Transcribe 2.5**. Zero data retention applied to every transcription request: the model provider doesn't store the audio or transcripts. **Speakers' voices were not used to train any model.**

**License.** All recordings (video, audio and subtitles) are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each package includes `LICENSE.txt`, and the license is also in every video and audio file's metadata.
