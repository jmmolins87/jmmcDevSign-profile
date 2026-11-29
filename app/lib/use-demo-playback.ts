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

export function useDemoPlayback(options: PlaybackOptions): DemoPlaybackHandle {
  const [controller] = useState(() => createDemoPlayback(options));
  useEffect(() => { controller.updateOptions(options); }, [controller, options]);
  const continuous = options.continuous === true;
  const guideOpen = useDemoGuideOpen();
  useEffect(() => {
    if (!continuous) return;
    function syncVisibility() {
      controller.setVisible(!document.hidden && !guideOpen);
    }

    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, [continuous, controller, guideOpen]);
  useEffect(() => {
    if (continuous) controller.autoplay();
    return () => controller.stop();
  }, [continuous, controller]);
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  return { state, error: controller.getError(), steps: options.steps, continuous, start: controller.start, advance: controller.advance, pause: controller.pause, resume: controller.resume, reset: controller.reset };
}
