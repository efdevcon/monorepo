"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import { Link } from "@/components/common/link";
import {
  ensureIpfsServiceWorker,
  ipfsGatewayUrl,
  resolveIpfsVideo,
} from "@/utils/ipfs";
import { IpfsControls, type QualityOption } from "./IpfsControls";

export type IpfsPlayerStatus = "starting" | "loading" | "ready" | "error" | "unsupported" | "incompatible";
type Status = IpfsPlayerStatus;

/**
 * Within this ratio difference the video fills its box (object-fit: cover,
 * cropping a pixel or two) instead of letterboxing with thin black bars;
 * clearly different shapes (e.g. old 4:3 recordings) stay fully visible.
 */
const COVER_TOLERANCE = 0.03;

function fitFor(video: HTMLVideoElement): "cover" | "contain" {
  const { videoWidth, videoHeight, clientWidth, clientHeight } = video;
  if (!videoWidth || !videoHeight || !clientWidth || !clientHeight) return "contain";
  const videoRatio = videoWidth / videoHeight;
  const boxRatio = clientWidth / clientHeight;
  return Math.abs(videoRatio / boxRatio - 1) <= COVER_TOLERANCE ? "cover" : "contain";
}

/** One entry per height; where AV1 and H.264 share a height, the AV1 level. */
function qualityOptions(levels: Hls["levels"]): QualityOption[] {
  const byHeight = new Map<number, QualityOption & { av1: boolean }>();
  levels.forEach((level, index) => {
    if (!level.height) return;
    const av1 = (level.videoCodec ?? "").startsWith("av01");
    const current = byHeight.get(level.height);
    if (!current || (av1 && !current.av1)) {
      byHeight.set(level.height, { level: index, height: level.height, av1 });
    }
  });
  return [...byHeight.values()]
    .sort((a, b) => b.height - a.height)
    .map(({ level, height }) => ({ level, height }));
}

const isCaptionTrack = (track: TextTrack) => track.kind === "subtitles" || track.kind === "captions";

const MESSAGES: Record<Status, string> = {
  starting: "Starting in-browser IPFS node…",
  loading: "Finding peers and verifying video from IPFS…",
  ready: "",
  error: "This video couldn't be retrieved from the IPFS network right now. It may not be pinned by any reachable peer.",
  unsupported: "Your browser can't run the verified IPFS player (service workers are unavailable).",
  incompatible: "Your browser can't play this video's format. Try the YouTube tab, or a newer browser.",
};

/**
 * Devcon's own nodes answer within a second or two. Still loading after this
 * long means the service worker has fallen back to the community swarm, which
 * is slower, so the overlay says why the wait is longer.
 */
const SLOW_AFTER_MS = 6_000;
const SLOW_MESSAGE = "The video is being fetched from community IPFS peers. The first load can take longer.";

/**
 * Plays an IPFS video through the IPFS service worker: every request goes to
 * `/ipfs/<cid>/…` on our own origin, and the worker serves it via Helia's
 * verified-fetch — each block is checked against the CID before playback.
 *
 * The CID is either a single video file, or an HLS package (a directory with
 * master.m3u8 at its root), which plays through hls.js — or natively where
 * Media Source Extensions are missing (older iOS). Either way the player draws
 * its own controls (IpfsControls), so it looks the same in every browser.
 */
export const IpfsPlayer = ({
  cid,
  title,
  onStatusChange,
}: {
  cid: string;
  title?: string;
  /** Lets the page show the playback state elsewhere (e.g. "Verified from IPFS"). */
  onStatusChange?: (status: IpfsPlayerStatus) => void;
}) => {
  const [status, setStatus] = useState<Status>("starting");

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (status !== "loading") return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [status]);
  const [fit, setFit] = useState<"cover" | "contain">("contain");
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const nativeHlsRef = useRef(false);
  const hlsRef = useRef<Hls | null>(null);
  const [qualities, setQualities] = useState<QualityOption[]>([]);
  const [quality, setQuality] = useState(-1);
  const [playingHeight, setPlayingHeight] = useState<number | null>(null);
  const [hasCaptions, setHasCaptions] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    nativeHlsRef.current = false;

    setStatus("starting");
    setQualities([]);
    setQuality(-1);
    setPlayingHeight(null);
    setHasCaptions(false);
    setCaptionsOn(false);

    // Subtitles of a single file or of natively played HLS appear as text
    // tracks; hls.js reports its own (below).
    const onAddTrack = () => {
      if (!hlsRef.current) setHasCaptions(Array.from(video.textTracks).some(isCaptionTrack));
    };
    video.textTracks.addEventListener("addtrack", onAddTrack);

    // Keep the cover/contain choice right when the player changes size
    // (fullscreen, window resizes).
    const resize = new ResizeObserver(() => setFit(fitFor(video)));
    resize.observe(video);

    (async () => {
      if (!(await ensureIpfsServiceWorker())) {
        if (!cancelled) setStatus("unsupported");
        return;
      }
      if (cancelled) return;
      setStatus("loading");

      const source = await resolveIpfsVideo(cid);
      if (cancelled) return;

      if (source.kind === "unavailable") return setStatus("error");

      if (source.kind === "file") {
        video.src = source.url;
        return;
      }

      const { default: Hls } = await import("hls.js");
      if (cancelled) return;

      if (Hls.isSupported()) {
        const instance = new Hls();
        hlsRef.current = instance;
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          if (!cancelled) setQualities(qualityOptions(instance.levels));
        });
        instance.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          if (!cancelled) setPlayingHeight(instance.levels[data.level]?.height ?? null);
        });
        instance.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_event, data) => {
          if (!cancelled) setHasCaptions(data.subtitleTracks.length > 0);
        });
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal && !cancelled) {
            console.warn("IPFS HLS playback error", data);
            const incompatible =
              data.details === Hls.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR ||
              data.details === Hls.ErrorDetails.BUFFER_INCOMPATIBLE_CODECS_ERROR;
            setStatus(incompatible ? "incompatible" : "error");
          }
        });
        instance.loadSource(source.url);
        instance.attachMedia(video);
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        nativeHlsRef.current = true;
        video.src = source.url;
      } else {
        setStatus("unsupported");
      }
    })().catch((err) => {
      console.warn("IPFS player failed", err);
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
      video.textTracks.removeEventListener("addtrack", onAddTrack);
      resize.disconnect();
      hlsRef.current?.destroy();
      hlsRef.current = null;
      video.removeAttribute("src");
      video.load();
    };
  }, [cid]);

  const chooseQuality = useCallback((level: number) => {
    setQuality(level);
    if (hlsRef.current) hlsRef.current.nextLevel = level;
  }, []);

  const showCaptions = useCallback((on: boolean) => {
    setCaptionsOn(on);
    const hls = hlsRef.current;
    if (hls) {
      hls.subtitleTrack = on ? Math.max(0, hls.subtitleTrack) : -1;
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    // The browser draws the captions, so the viewer's own caption settings
    // (size, colours, background) apply.
    const tracks = Array.from(video.textTracks).filter(isCaptionTrack);
    tracks.forEach((track, i) => (track.mode = on && i === 0 ? "showing" : "disabled"));
  }, []);

  const overlay = MESSAGES[status];
  const failed = status === "error" || status === "unsupported" || status === "incompatible";

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-black">
      <video
        ref={videoRef}
        preload="metadata"
        playsInline
        aria-label={title ? `${title} (IPFS)` : "IPFS video"}
        className={`block w-full h-full ${fit === "cover" ? "object-cover" : "object-contain"}`}
        onLoadedMetadata={(e) => {
          setFit(fitFor(e.currentTarget));
          setStatus("ready");
        }}
        // Fires when the intrinsic size changes, e.g. hls.js switching renditions.
        onResize={(e) => setFit(fitFor(e.currentTarget))}
        onError={(e) => {
          // Ignore the error fired by the cleanup's removeAttribute("src").
          if (!e.currentTarget.getAttribute("src")) return;
          const unplayable =
            nativeHlsRef.current &&
            e.currentTarget.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
          setStatus(unplayable ? "incompatible" : "error");
        }}
      />

      {/* Both refs are set by now: "ready" comes from the video's loadedmetadata. */}
      {status === "ready" && videoRef.current && containerRef.current && (
        <IpfsControls
          video={videoRef.current}
          container={containerRef.current}
          qualities={qualities}
          quality={quality}
          playingHeight={playingHeight}
          onQuality={chooseQuality}
          hasCaptions={hasCaptions}
          captionsOn={captionsOn}
          onCaptions={showCaptions}
        />
      )}

      {overlay && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/70 p-6 text-center text-white">
          {!failed && (
            <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          <p className="max-w-md text-sm">{overlay}</p>
          {slow && status === "loading" && <p className="max-w-md text-xs opacity-80">{SLOW_MESSAGE}</p>}
          {failed && status !== "incompatible" && (
            <Link
              href={ipfsGatewayUrl(cid)}
              className="pointer-events-auto text-xs underline opacity-80"
            >
              Try a public gateway (unverified) 🡥
            </Link>
          )}
        </div>
      )}
    </div>
  );
};
