"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

/**
 * Custom controls for the IPFS player. Browsers draw their own controls
 * differently, so the player hides those and renders these instead, which
 * look the same everywhere. Captions are the exception: the browser still
 * draws those, so they follow the viewer's own caption settings.
 *
 * Keyboard shortcuts (once the player has been clicked):
 *   Space / k  play · pause     ← / →  seek 5s     j / l  seek 10s
 *   ↑ / ↓      volume           0–9    jump to 0–90%
 *   m  mute    c  captions      i  picture-in-picture    f  fullscreen
 */

export type QualityOption = { level: number; height: number };

type Props = {
  video: HTMLVideoElement;
  /** The element that goes fullscreen (video + controls). */
  container: HTMLElement;
  qualities: QualityOption[];
  /** Selected level, -1 for automatic. */
  quality: number;
  playingHeight: number | null;
  onQuality: (level: number) => void;
  hasCaptions: boolean;
  captionsOn: boolean;
  onCaptions: (on: boolean) => void;
};

/** Controls fade out after this long without activity while playing. */
const IDLE_MS = 3000;

export function IpfsControls({
  video,
  container,
  qualities,
  quality,
  playingHeight,
  onQuality,
  hasCaptions,
  captionsOn,
  onCaptions,
}: Props) {
  const media = useMediaState(video);
  const fullscreen = useIsFullscreen(container);
  const [idle, wake] = useIdle(IDLE_MS);
  const [menuOpen, setMenuOpen] = useState(false);
  const visible = !idle || media.paused || menuOpen;
  usePlaceCaptions(video);

  // Start the idle timer when playback starts, also without pointer activity.
  useEffect(() => {
    if (!media.paused) wake();
  }, [media.paused, wake]);

  const toggleCaptions = () => hasCaptions && onCaptions(!captionsOn);

  const shortcuts: Record<string, () => void> = {
    " ": () => togglePlay(video),
    k: () => togglePlay(video),
    ArrowLeft: () => seekBy(video, -5),
    ArrowRight: () => seekBy(video, 5),
    j: () => seekBy(video, -10),
    l: () => seekBy(video, 10),
    ArrowUp: () => changeVolume(video, 0.1),
    ArrowDown: () => changeVolume(video, -0.1),
    m: () => toggleMute(video),
    c: toggleCaptions,
    i: () => togglePip(video),
    f: () => toggleFullscreen(container, video),
    ...Object.fromEntries(
      Array.from({ length: 10 }, (_, n) => [String(n), () => seekTo(video, (n / 10) * video.duration)])
    ),
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // Space and Enter on a focused button press that button.
    if ((e.key === " " || e.key === "Enter") && (e.target as HTMLElement).closest("button")) return;
    const action = shortcuts[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!action) return;
    e.preventDefault();
    action();
    wake();
  };

  // Browsers also send pointermove when the element under a resting cursor
  // changes (e.g. the controls fading out); only real movement is activity.
  const lastPointer = useRef({ x: NaN, y: NaN, type: "mouse" });
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.clientX === lastPointer.current.x && e.clientY === lastPointer.current.y) return;
    lastPointer.current = { ...lastPointer.current, x: e.clientX, y: e.clientY };
    wake();
  };
  const onPointerDown = (e: React.PointerEvent) => {
    lastPointer.current.type = e.pointerType;
    wake();
  };

  // A tap on a touch screen while the controls are hidden only shows them.
  const onSurfaceClick = () => {
    if (lastPointer.current.type === "touch" && !visible) return;
    togglePlay(video);
  };

  // Scrolling over the volume control changes the volume. A native listener,
  // since React's wheel listeners are passive and can't stop the page scrolling.
  const volumeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = volumeRef.current;
    if (!element) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      changeVolume(video, e.deltaY < 0 ? 0.05 : -0.05);
      wake();
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [video, wake]);

  const { currentTime, duration, volume } = media;

  return (
    <div
      tabIndex={-1}
      className={`absolute inset-0 z-10 outline-none ${visible ? "" : "cursor-none"}`}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
    >
      {/* The picture: click to play/pause, double click for fullscreen. */}
      <div
        className="absolute inset-0"
        onClick={onSurfaceClick}
        onDoubleClick={() => toggleFullscreen(container, video)}
      />

      {media.buffering && <Spinner />}

      {!media.started && (
        <button
          type="button"
          aria-label="Play"
          onClick={() => togglePlay(video)}
          className="plain absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <PlayIcon className="ml-1 h-8 w-8" />
        </button>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pb-1.5 pt-12 text-white transition-opacity duration-300 ${
          visible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <Slider
          label="Seek"
          value={duration ? currentTime / duration : 0}
          buffered={duration ? media.bufferedEnd / duration : 0}
          valueText={`${formatTime(currentTime)} of ${formatTime(duration)}`}
          step={duration ? 5 / duration : 0.01}
          tooltip={(fraction) => formatTime(fraction * duration)}
          onChange={(fraction) => seekTo(video, fraction * duration)}
          commitOnRelease
        />

        <div className="flex items-center gap-0.5">
          <IconButton label={media.paused ? "Play (k)" : "Pause (k)"} onClick={() => togglePlay(video)}>
            {media.paused ? <PlayIcon className="h-6 w-6" /> : <PauseIcon className="h-6 w-6" />}
          </IconButton>

          <div ref={volumeRef} className="group/volume flex items-center">
            <IconButton label={volume ? "Mute (m)" : "Unmute (m)"} onClick={() => toggleMute(video)}>
              <VolumeIcon level={volume} className="h-6 w-6" />
            </IconButton>
            {/* Always visible from sm up; on phones it opens on hover/focus. */}
            <div className="w-0 overflow-hidden transition-[width] duration-200 focus-within:w-20 group-hover/volume:w-20 sm:w-20">
              <div className="w-20 pl-1 pr-3">
                <Slider
                  label="Volume"
                  value={volume}
                  valueText={`${Math.round(volume * 100)}%`}
                  step={0.1}
                  onChange={(fraction) => setVolume(video, fraction)}
                />
              </div>
            </div>
          </div>

          <span className="ml-2 whitespace-nowrap text-[13px] tabular-nums text-white/90">
            {formatTime(currentTime)} <span className="text-white/50">/ {formatTime(duration)}</span>
          </span>

          <div className="flex-1" />

          {hasCaptions && (
            <IconButton label={`Captions ${captionsOn ? "off" : "on"} (c)`} pressed={captionsOn} onClick={toggleCaptions}>
              <CaptionsIcon className="h-6 w-6" />
              <span
                className={`absolute bottom-1 left-1/2 h-0.5 -translate-x-1/2 rounded-full bg-white transition-all ${
                  captionsOn ? "w-4" : "w-0"
                }`}
              />
            </IconButton>
          )}

          {qualities.length > 1 && (
            <QualityMenu
              qualities={qualities}
              quality={quality}
              playingHeight={playingHeight}
              onQuality={onQuality}
              open={menuOpen}
              onOpenChange={setMenuOpen}
            />
          )}

          {pipSupported() && (
            <IconButton label="Picture-in-picture (i)" onClick={() => togglePip(video)}>
              <PipIcon className="h-[22px] w-[22px]" />
            </IconButton>
          )}

          <IconButton
            label={fullscreen ? "Exit fullscreen (f)" : "Fullscreen (f)"}
            onClick={() => toggleFullscreen(container, video)}
          >
            {fullscreen ? <FullscreenExitIcon className="h-6 w-6" /> : <FullscreenIcon className="h-6 w-6" />}
          </IconButton>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ media actions */

function togglePlay(video: HTMLVideoElement) {
  if (video.paused || video.ended) video.play().catch(() => {});
  else video.pause();
}

function seekTo(video: HTMLVideoElement, time: number) {
  if (Number.isFinite(video.duration)) video.currentTime = clamp(time, 0, video.duration);
}

function seekBy(video: HTMLVideoElement, seconds: number) {
  seekTo(video, video.currentTime + seconds);
}

function setVolume(video: HTMLVideoElement, volume: number) {
  video.volume = clamp(volume, 0, 1);
  video.muted = video.volume === 0;
}

function changeVolume(video: HTMLVideoElement, delta: number) {
  setVolume(video, (video.muted ? 0 : video.volume) + delta);
}

function toggleMute(video: HTMLVideoElement) {
  if (video.muted || video.volume === 0) setVolume(video, video.volume || 0.5);
  else video.muted = true;
}

/** Not in Firefox, which shows its own picture-in-picture toggle instead. */
function pipSupported() {
  return typeof document !== "undefined" && !!document.pictureInPictureEnabled;
}

function togglePip(video: HTMLVideoElement) {
  if (!pipSupported()) return;
  if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
  else video.requestPictureInPicture().catch(() => {});
}

function toggleFullscreen(container: HTMLElement, video: HTMLVideoElement) {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (container.requestFullscreen) container.requestFullscreen().catch(() => {});
  // iPhone Safari only allows fullscreen on the video itself.
  else (video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
}

/* --------------------------------------------------------------------- hooks */

type MediaState = {
  paused: boolean;
  /** Playback has started at least once (hides the big play button). */
  started: boolean;
  /** Playing, but waiting for data. */
  buffering: boolean;
  currentTime: number;
  duration: number;
  /** End of the buffered range around the playhead. */
  bufferedEnd: number;
  /** 0–1; 0 while muted. */
  volume: number;
};

const MEDIA_EVENTS = [
  "play", "pause", "ended", "playing", "waiting", "canplay",
  "timeupdate", "durationchange", "progress", "seeked", "volumechange",
];

function readMediaState(video: HTMLVideoElement): MediaState {
  const { currentTime, buffered } = video;
  let bufferedEnd = 0;
  for (let i = 0; i < buffered.length; i++) {
    if (buffered.start(i) <= currentTime + 0.5 && currentTime <= buffered.end(i)) bufferedEnd = buffered.end(i);
  }
  return {
    paused: video.paused,
    started: !video.paused || video.played.length > 0,
    buffering: !video.paused && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA,
    currentTime,
    duration: Number.isFinite(video.duration) ? video.duration : 0,
    bufferedEnd,
    volume: video.muted ? 0 : video.volume,
  };
}

/** The video's playback state, re-read on every media event. */
function useMediaState(video: HTMLVideoElement) {
  const [state, setState] = useState(() => readMediaState(video));
  useEffect(() => {
    const update = () => setState(readMediaState(video));
    MEDIA_EVENTS.forEach((event) => video.addEventListener(event, update));
    return () => MEDIA_EVENTS.forEach((event) => video.removeEventListener(event, update));
  }, [video]);
  return state;
}

function useIsFullscreen(element: HTMLElement) {
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === element);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, [element]);
  return fullscreen;
}

/** `idle` turns true `ms` after the last `wake()`. */
function useIdle(ms: number) {
  const [idle, setIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIdle(true), ms);
  }, [ms]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [idle, wake] as const;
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
function usePlaceCaptions(video: HTMLVideoElement) {
  useEffect(() => {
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
  }, [video]);
}

/* ------------------------------------------------------------------- widgets */

const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80";

function IconButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`plain relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white ${FOCUS_RING}`}
    >
      {children}
    </button>
  );
}

function Spinner() {
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-2 border-white/30 border-t-white" />
  );
}

/**
 * A horizontal slider (seek bar, volume) drawn with plain elements, so it
 * looks the same in every browser. Values are fractions from 0 to 1.
 */
function Slider({
  label,
  value,
  buffered,
  valueText,
  step,
  tooltip,
  onChange,
  commitOnRelease = false,
}: {
  label: string;
  value: number;
  buffered?: number;
  valueText: string;
  /** Arrow key step. */
  step: number;
  /** Text shown above the pointer, e.g. the time at that position. */
  tooltip?: (fraction: number) => string;
  onChange: (fraction: number) => void;
  /** Report a drag only when it ends (seeking on every move is wasteful). */
  commitOnRelease?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? value;
  const pointerAt = drag ?? hover;

  const fractionAt = (e: React.PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect();
    return clamp((e.clientX - rect.left) / rect.width, 0, 1);
  };
  const dragTo = (fraction: number) => {
    setDrag(fraction);
    if (!commitOnRelease) onChange(fraction);
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(shown * 100)}
      aria-valuetext={valueText}
      className="group/slider relative flex h-4 w-full cursor-pointer touch-none items-center focus-visible:outline-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragTo(fractionAt(e));
      }}
      onPointerMove={(e) => {
        setHover(fractionAt(e));
        if (drag !== null) dragTo(fractionAt(e));
      }}
      onPointerUp={(e) => {
        if (drag === null) return;
        onChange(fractionAt(e));
        setDrag(null);
      }}
      onPointerCancel={() => setDrag(null)}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!direction) return;
        // Handled here, so the player's own arrow shortcuts don't also fire.
        e.preventDefault();
        e.stopPropagation();
        onChange(clamp(value + direction * step, 0, 1));
      }}
    >
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-[height] duration-150 group-hover/slider:h-1.5">
        {buffered !== undefined && (
          <div className="absolute inset-y-0 left-0 bg-white/35" style={{ width: percent(buffered) }} />
        )}
        <div className="absolute inset-y-0 left-0 bg-white" style={{ width: percent(shown) }} />
      </div>

      <div
        className={`pointer-events-none absolute h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow transition-transform duration-150 group-hover/slider:scale-100 group-focus-visible/slider:scale-100 ${
          drag === null ? "scale-0" : "scale-100"
        }`}
        style={{ left: percent(shown) }}
      />

      {tooltip && pointerAt !== null && (
        <div
          className="pointer-events-none absolute bottom-5 -translate-x-1/2 rounded bg-black/80 px-1.5 py-0.5 text-[12px] tabular-nums text-white"
          style={{ left: percent(clamp(pointerAt, 0.03, 0.97)) }}
        >
          {tooltip(pointerAt)}
        </div>
      )}
    </div>
  );
}

function QualityMenu({
  qualities,
  quality,
  playingHeight,
  onQuality,
  open,
  onOpenChange,
}: {
  qualities: QualityOption[];
  quality: number;
  playingHeight: number | null;
  onQuality: (level: number) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Close on a click anywhere outside the menu.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onOpenChange(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onOpenChange]);

  const auto = quality === -1;
  const playing = playingHeight ? `${playingHeight}p` : "";
  const options = [
    { level: -1, label: "Auto", hint: playing },
    ...qualities.map((q) => ({ level: q.level, label: `${q.height}p`, hint: "" })),
  ];
  const buttonLabel = auto ? playing || "Auto" : options.find((o) => o.level === quality)?.label;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title="Quality"
        aria-label={`Quality: ${auto ? "auto" : buttonLabel}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className={`plain flex h-10 shrink-0 items-center rounded-full px-2.5 text-[13px] font-medium tabular-nums text-white/90 transition-colors hover:bg-white/15 hover:text-white ${FOCUS_RING}`}
      >
        {buttonLabel}
        {auto && <span className="ml-1 text-[10px] uppercase tracking-wide text-white/50">auto</span>}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Quality"
          className="absolute bottom-12 right-0 min-w-[140px] rounded-lg bg-black/85 p-1 shadow-lg backdrop-blur-md"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            onOpenChange(false);
          }}
        >
          {options.map((option) => {
            const checked = option.level === quality;
            return (
              <button
                key={option.level}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                autoFocus={checked}
                onClick={() => {
                  onQuality(option.level);
                  onOpenChange(false);
                }}
                className="plain flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] text-white/90 hover:bg-white/15 focus-visible:bg-white/15 focus-visible:outline-none"
              >
                <span className={`w-3 ${checked ? "" : "invisible"}`}>✓</span>
                <span className="flex-1">{option.label}</span>
                <span className="text-[11px] text-white/50">{option.hint}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------- utils */

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const percent = (fraction: number) => `${fraction * 100}%`;

/** 75 → "1:15", 3725 → "1:02:05". */
function formatTime(seconds: number) {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/* --------------------------------------------------------------------- icons */

type IconProps = { className?: string };

const strokeProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
} as const;

const PlayIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
    <path d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10.2-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6z" />
  </svg>
);

const PauseIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
    <rect x="6.5" y="5" width="3.75" height="14" rx="1" />
    <rect x="13.75" y="5" width="3.75" height="14" rx="1" />
  </svg>
);

/** Speaker with 0 (muted), 1 or 2 waves depending on the level. */
const VolumeIcon = ({ level, className }: IconProps & { level: number }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
    <path d="M3 9.5v5a1 1 0 0 0 1 1h3l4.3 3.6a.75.75 0 0 0 1.2-.6V5.5a.75.75 0 0 0-1.2-.6L7 8.5H4a1 1 0 0 0-1 1z" />
    {level === 0 && <path d="M16 9.5l5 5m0-5l-5 5" {...strokeProps} />}
    {level > 0 && <path d="M15.5 9a4 4 0 0 1 0 6" {...strokeProps} />}
    {level > 0.5 && <path d="M18 6.5a7.5 7.5 0 0 1 0 11" {...strokeProps} />}
  </svg>
);

const CaptionsIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} {...strokeProps}>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="M10.5 10.3a2 2 0 1 0 0 3.4M17 10.3a2 2 0 1 0 0 3.4" />
  </svg>
);

const PipIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} {...strokeProps}>
    <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
    <rect x="12" y="11.5" width="7" height="5" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

const FullscreenIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} {...strokeProps} strokeWidth={2}>
    <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />
  </svg>
);

const FullscreenExitIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} {...strokeProps} strokeWidth={2}>
    <path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20" />
  </svg>
);
