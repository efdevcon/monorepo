"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Link } from "@/components/common/link";
import {
  ensureIpfsServiceWorker,
  ipfsGatewayUrl,
  resolveIpfsVideo,
  type IpfsVideoSource,
} from "@/utils/ipfs";
import type { IpfsVideoFailure } from "./IpfsVideoElement";

export type IpfsPlayerStatus = "starting" | "loading" | "ready" | "error" | "unsupported" | "incompatible";
type Status = IpfsPlayerStatus;

/** Video.js is only downloaded once a video is about to play. */
const IpfsVideoElement = dynamic(() => import("./IpfsVideoElement"), { ssr: false });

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

type Playable = Exclude<IpfsVideoSource, { kind: "unavailable" }>;

/**
 * Plays an IPFS video through the IPFS service worker: every request goes to
 * `/ipfs/<cid>/…` on our own origin, and the worker serves it via Helia's
 * verified-fetch — each block is checked against the CID before playback.
 *
 * The CID is either a single video file, or an HLS package (a directory with
 * master.m3u8 at its root). Both play in Video.js (IpfsVideoElement), HLS
 * through hls.js.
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
  const [source, setSource] = useState<Playable | null>(null);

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

  useEffect(() => {
    let cancelled = false;
    setStatus("starting");
    setSource(null);

    (async () => {
      if (!(await ensureIpfsServiceWorker())) {
        if (!cancelled) setStatus("unsupported");
        return;
      }
      if (cancelled) return;
      setStatus("loading");

      const resolved = await resolveIpfsVideo(cid);
      if (cancelled) return;
      if (resolved.kind === "unavailable") return setStatus("error");
      setSource(resolved);
    })().catch((err) => {
      console.warn("IPFS player failed", err);
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
    };
  }, [cid]);

  const onReady = useCallback(() => setStatus("ready"), []);
  const onFailed = useCallback((failure: IpfsVideoFailure) => setStatus(failure), []);

  const overlay = MESSAGES[status];
  const failed = status === "error" || status === "unsupported" || status === "incompatible";

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {source && (
        <IpfsVideoElement
          key={source.url}
          kind={source.kind}
          url={source.url}
          title={title}
          onReady={onReady}
          onFailed={onFailed}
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
