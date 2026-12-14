"use client";

import { useSyncExternalStore } from "react";
import type { FeedbackError, FeedbackSource } from "./types";

/**
 * App-wide "open the feedback sheet" request, same pattern as the DevaBot
 * panel: the sheet is mounted once in the root layout, and any place (Home,
 * My Devcon, the crash page, the `/feedback` link) opens it without a
 * callback through the tree. `openedAt` makes a repeat request a new object.
 */
export interface FeedbackRequest {
  source: FeedbackSource;
  error?: FeedbackError;
  openedAt: number;
}

/**
 * Switch for the in-app feedback form. Off: every entry point (Home, My Devcon,
 * the crash and 404 pages, the `/feedback` link) still opens the sheet, which
 * then points to the support email instead of the form. The form, outbox and
 * Notion pipeline stay in place, so flipping this back re-enables it.
 */
export const FEEDBACK_FORM_ENABLED = false;
export const SUPPORT_EMAIL = "support@devcon.org";

let current: FeedbackRequest | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((cb) => cb());
}

export function openFeedback(req: { source?: FeedbackSource; error?: FeedbackError } = {}): void {
  current = { source: req.source ?? "feedback", error: req.error, openedAt: Date.now() };
  emit();
}

export function closeFeedback(): void {
  if (!current) return;
  current = null;
  emit();
}

export function useFeedbackRequest(): FeedbackRequest | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => current,
    () => null
  );
}

/**
 * The root-layout crash page has no providers and no sheet. It stores the
 * error here and sends the browser to `/?feedback=crash`; the sheet picks it
 * up on load. sessionStorage: one tab, gone when the tab closes.
 */
export const FEEDBACK_PARAM = "feedback";
const CRASH_KEY = "feedback.crash";

export function describeError(error: Error & { digest?: string }): FeedbackError {
  return {
    message: String(error.message || error.name || "Unknown error").slice(0, 1_000),
    digest: error.digest,
    stack: error.stack?.split("\n").slice(0, 8).join("\n").slice(0, 2_000),
  };
}

export function rememberCrash(error: Error & { digest?: string }): void {
  try {
    sessionStorage.setItem(CRASH_KEY, JSON.stringify(describeError(error)));
  } catch {}
}

export function takeRememberedCrash(): FeedbackError | null {
  try {
    const raw = sessionStorage.getItem(CRASH_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(CRASH_KEY);
    return JSON.parse(raw) as FeedbackError;
  } catch {
    return null;
  }
}
