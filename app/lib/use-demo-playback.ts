"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useDemoGuideOpen } from "@/app/components/demo-guide";
import { createDemoPlayback, type PlaybackOptions, type PlaybackState, type PlaybackStep } from "@/app/lib/demo-playback";
export type { PlaybackState, PlaybackStep } from "@/app/lib/demo-playback";

export type DemoPlaybackHandle = {
  state: PlaybackState;
  error: string | null;
  steps: readonly PlaybackStep[];
  continuous?: boolean;
  start: () => Promise<PlaybackState>;
  advance: () => Promise<PlaybackState>;
  pause: () => Promise<PlaybackState>;
  resume: () => Promise<PlaybackState>;
  reset: () => Promise<PlaybackState>;
};

export function useDemoPlayback(options: PlaybackOptions & { suspended?: boolean; autoStartAfterMs?: number; autoRepeatAfterMs?: number }): DemoPlaybackHandle {
  const [controller] = useState(() => createDemoPlayback(options));
  useEffect(() => { controller.updateOptions(options); }, [controller, options]);
  const continuous = options.continuous === true;
  const { suspended, autoStartAfterMs, autoRepeatAfterMs } = options;
  const guideOpen = useDemoGuideOpen();
  useEffect(() => {
    function syncVisibility() {
      controller.setVisible(!document.hidden && !guideOpen && !suspended);
    }

    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, [controller, guideOpen, suspended]);
  useEffect(() => {
    if (continuous) controller.autoplay();
    return () => controller.stop();
  }, [continuous, controller]);
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  const autoDelay = state.status === "idle" ? autoStartAfterMs : state.status === "completed" ? autoRepeatAfterMs : undefined;
  useEffect(() => {
    if (autoDelay === undefined || guideOpen || suspended) return;
    let timer: number | undefined;
    function scheduleWhenVisible() {
      if (timer !== undefined) window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(() => controller.autoplay(), autoDelay);
    }
    scheduleWhenVisible();
    document.addEventListener("visibilitychange", scheduleWhenVisible);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", scheduleWhenVisible);
    };
  }, [autoDelay, controller, guideOpen, suspended]);
  return { state, error: controller.getError(), steps: options.steps, continuous, start: controller.start, advance: controller.advance, pause: controller.pause, resume: controller.resume, reset: controller.reset };
}
