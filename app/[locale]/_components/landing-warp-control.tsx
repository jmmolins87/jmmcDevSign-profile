"use client";

import { usePublicCopy } from "@/app/lib/use-public-copy";

type LandingWarpControlProps = Readonly<{
  isDisabled: boolean;
  isPlaying: boolean;
  onToggle: () => void;
}>;

export function LandingWarpControl({ isDisabled, isPlaying, onToggle }: LandingWarpControlProps) {
  const t = usePublicCopy();
  return (
    <button
      aria-disabled={isDisabled}
      aria-label={isDisabled ? t("Warp pausado por preferencia de movimiento reducido") : isPlaying ? t("Pausar warp continuo") : t("Reanudar warp continuo")}
      aria-pressed={isPlaying}
      className="relative z-20 mt-space-sm inline-flex min-h-11 items-center gap-space-sm self-end border border-border bg-background/90 px-space-sm font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant backdrop-blur-sm transition-colors hover:border-accent hover:text-primary motion-safe:active:scale-[0.98] lg:absolute lg:bottom-space-2xl lg:end-margin lg:mt-0 lg:min-h-10"
      data-hero-warp-control
      onClick={onToggle}
      type="button"
    >
      <span aria-hidden="true" className="text-accent">✦</span>
      <span>{isDisabled ? "WARP PAUSED" : isPlaying ? "PAUSE WARP" : "PLAY WARP"}</span>
      <span aria-hidden="true">{isDisabled || !isPlaying ? "{ ▶ }" : "{ || }"}</span>
    </button>
  );
}
