"use client";

/**
 * The Video.js part of the IPFS player, in its own module so IpfsPlayer can
 * load it with next/dynamic: the player code is only downloaded when someone
 * opens an IPFS video.
 *
 * Playback runs on hls.js (HlsJsVideo); the default skin brings the controls:
 * quality, captions, picture-in-picture, fullscreen, speed and keyboard
 * shortcuts. Captions are drawn by the browser, so viewers' caption settings
 * apply.
 */

import "@videojs/react/video/skin.css";
import React, { useEffect, useRef, useState } from "react";
import { usePlayer, Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import { HlsJsVideo, type HlsEngineConfig } from "@videojs/react/media/hlsjs-video";

/**
 * hls.js gives up on a request after 10s without a first byte. Through the
 * community swarm, the service worker can need up to 30s for a file (e.g. the
 * subtitle playlist), so wait as long as it does and retry before giving up.
 */
const patient = (maxLoadTimeMs: number) => {
  const retry = { maxNumRetry: 3, retryDelayMs: 1_000, maxRetryDelayMs: 8_000 };
  return { default: { maxTimeToFirstByteMs: 35_000, maxLoadTimeMs, timeoutRetry: retry, errorRetry: retry } };
};
const HLS_ENGINE: HlsEngineConfig = {
  hlsJs: {
    manifestLoadPolicy: patient(60_000),
    playlistLoadPolicy: patient(60_000),
    fragLoadPolicy: patient(120_000),
  },
};

/**
 * Within this ratio difference the video fills its box (object-fit: cover,
 * cropping a pixel or two) instead of letterboxing with thin black bars;
 * clearly different shapes (e.g. old 4:3 recordings) stay fully visible.
 */
const COVER_TOLERANCE = 0.03;

function fitFor(video: HTMLVideoElement): "cover" | "contain" {
  const { videoWidth, videoHeight, clientWidth, clientHeight } = video;
  if (!videoWidth || !videoHeight || !clientWidth || !clientHeight) return "contain";
  return Math.abs(videoWidth / videoHeight / (clientWidth / clientHeight) - 1) <= COVER_TOLERANCE
    ? "cover"
    : "contain";
}

/**
 * Caption line, counted from the bottom (-1 is the bottom line): one line up
 * from the edge. The control bar may cover them while it shows; they never move.
 */
const CAPTION_LINE = -2;

/**
 * The browser draws captions on the bottom line of the video, tight against
 * the edge. Place them a little higher, always at the same height (like
 * YouTube). Only the position changes; how they look stays up to the viewer's
 * caption settings.
 */
function usePlaceCaptions(videoRef: React.RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const place = () => {
      for (const track of Array.from(video.textTracks)) {
        if (track.mode !== "showing") continue;
        const active = new Set(Array.from(track.activeCues ?? []));
        let movedActive = false;
        for (const cue of Array.from(track.cues ?? [])) {
          const vttCue = cue as VTTCue;
          if (vttCue.line === CAPTION_LINE) continue;
          vttCue.line = CAPTION_LINE;
          if (active.has(cue)) movedActive = true;
        }
        // Browsers don't redraw a caption that is already on screen when its
        // position changes; switching the track off and on again does.
        if (movedActive) {
          track.mode = "hidden";
          track.mode = "showing";
        }
      }
    };
    // Tracks and cues keep arriving while the video plays (hls.js loads
    // subtitles in pieces), so place them again on every time update too.
    const events = ["timeupdate", "seeked"] as const;
    place();
    events.forEach((event) => video.addEventListener(event, place));
    video.textTracks.addEventListener("change", place);
    return () => {
      events.forEach((event) => video.removeEventListener(event, place));
      video.textTracks.removeEventListener("change", place);
    };
  }, [videoRef]);
}

export type IpfsVideoFailure = "error" | "incompatible";

type Props = {
  kind: "hls" | "file";
  url: string;
  title?: string;
  onReady: () => void;
  onFailed: (failure: IpfsVideoFailure) => void;
};

export default function IpfsVideoElement({ kind, url, title, onReady, onFailed }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [fit, setFit] = useState<"cover" | "contain">("contain");
  usePlaceCaptions(videoRef);

  // Listen on the <video> itself, so "ready" doesn't depend on how the media
  // component forwards events.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const refit = () => setFit(fitFor(video));
    const onLoadedMetadata = () => {
      refit();
      onReady();
    };
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("resize", refit); // intrinsic size changed (rendition switch)
    const observer = new ResizeObserver(refit); // element size changed (fullscreen)
    observer.observe(video);
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) onLoadedMetadata();
    return () => {
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("resize", refit);
      observer.disconnect();
    };
  }, [onReady]);

  const media = {
    ref: videoRef,
    preload: "metadata" as const,
    playsInline: true,
    "aria-label": title ? `${title} (IPFS)` : "IPFS video",
  };

  // Square corners and no hairline of its own: the page already frames the player.
  const skinStyle = {
    "--media-object-fit": fit,
    "--media-border-radius": "0",
    "--media-border-color": "transparent",
  } as React.CSSProperties;

  return (
    <VideoPlayer>
      <VideoSkin className="h-full w-full" style={skinStyle}>
        {kind === "hls" ? (
          <HlsJsVideo {...media} source={{ src: url, engine: HLS_ENGINE }} />
        ) : (
          <Video {...media} src={url} />
        )}
      </VideoSkin>
      <ErrorReporter kind={kind} onFailed={onFailed} />
    </VideoPlayer>
  );
}

/** Reports playback errors from the player store (the engine reports there). */
function ErrorReporter({ kind, onFailed }: Pick<Props, "kind" | "onFailed">) {
  const error = usePlayer((state) => state.error);
  useEffect(() => {
    if (!error) return;
    console.warn("IPFS playback error", error);
    // For HLS, "source not supported" means no rendition plays in this
    // browser. For a single file it is usually a failed fetch.
    const incompatible = kind === "hls" && error.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
    onFailed(incompatible ? "incompatible" : "error");
  }, [error, kind, onFailed]);
  return null;
}
