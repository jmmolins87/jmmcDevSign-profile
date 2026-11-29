"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/app/components/ui/button";
import { useLocale } from "@/app/lib/locale-context";

import styles from "./backoffice-panel.module.css";

const symbols = [
  ["NVIDIA", "NASDAQ:NVDA|1D"],
  ["Apple", "NASDAQ:AAPL|1D"],
  ["Microsoft", "NASDAQ:MSFT|1D"],
  ["Alphabet", "NASDAQ:GOOGL|1D"],
  ["Amazon", "NASDAQ:AMZN|1D"],
  ["TSMC", "NYSE:TSM|1D"],
];
const marketUrl = "https://www.tradingview.com/markets/stocks-usa/market-movers-large-cap/";

export function MarketChart() {
  const locale = useLocale();
  const english = locale === "en";
  const mount = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const title = english ? "Global stock watch" : "Cotizaciones de grandes empresas";

  useEffect(() => {
    const root = mount.current;
    if (!root) return;

    let disposeWidget = () => {};
    function loadWidget() {
      disposeWidget();
      setStatus("loading");
      const container = document.createElement("div");
      container.className = "tradingview-widget-container";
      container.classList.add(styles.marketWidget);
      const chart = document.createElement("div");
      chart.className = "tradingview-widget-container__widget";
      const script = document.createElement("script");
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
      script.async = true;
      script.textContent = JSON.stringify({
        symbols, locale, autosize: true, width: "100%", height: "100%", chartType: "line",
        colorTheme: document.documentElement.classList.contains("light") ? "light" : "dark",
        hideMarketStatus: false, showSymbolLogo: true, showVolume: false,
        dateRanges: ["1d|5", "1m|60", "3m|1D", "12m|1D"],
      });

      const timeout = window.setTimeout(() => setStatus("error"), 12000);
      function handleLoad(event: Event) {
        if (!(event.target instanceof HTMLIFrameElement)) return;
        event.target.title = title;
        window.clearTimeout(timeout);
        setStatus("ready");
      }
      container.addEventListener("load", handleLoad, true);
      script.onerror = () => {
        window.clearTimeout(timeout);
        setStatus("error");
      };
      container.append(chart, script);
      root?.replaceChildren(container);
      disposeWidget = () => {
        window.clearTimeout(timeout);
        container.removeEventListener("load", handleLoad, true);
        script.onerror = null;
        container.remove();
      };
    }

    loadWidget();
    let theme = document.documentElement.classList.contains("light");
    const themeObserver = new MutationObserver(() => {
      const next = document.documentElement.classList.contains("light");
      if (next === theme) return;
      theme = next;
      loadWidget();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => { themeObserver.disconnect(); disposeWidget(); };
  }, [attempt, locale, title]);

  return (
    <section className={styles.panel} aria-labelledby="market-chart-title">
      <div className={styles.panelHeader}>
        <div className="grid gap-space-xs">
          <h2 id="market-chart-title">{title}</h2>
          <p className="max-w-prose text-body-sm text-on-surface-variant">
            {english
              ? "Prices update automatically. Exchange data may be delayed. When markets close, the chart shows the last available quote."
              : "Los precios se actualizan solos. Los datos pueden llegar con retraso. Con el mercado cerrado se muestra la última cotización disponible."}
          </p>
        </div>
      </div>
      <div className={styles.marketFrame} data-market-status={status}>
        <div className={styles.marketMount} ref={mount} />
        {status !== "ready" ? (
          <div className={styles.marketFallback}>
            <p aria-live="polite">{status === "loading"
              ? (english ? "Loading stock chart…" : "Cargando cotizaciones…")
              : (english ? "The market chart is temporarily unavailable." : "La gráfica de mercado no está disponible temporalmente.")}
            </p>
            {status === "error" ? <Button onClick={() => setAttempt((value) => value + 1)} variant="secondary">{english ? "Retry" : "Reintentar"}</Button> : null}
          </div>
        ) : null}
      </div>
      <div className={styles.marketFooter}>
        <a className={styles.marketAttribution} href={marketUrl} rel="noopener nofollow" target="_blank">
          {english ? "Market data by TradingView" : "Datos de mercado de TradingView"} ↗
        </a>
        {status === "ready" ? (
          <Button onClick={() => setAttempt((value) => value + 1)} size="sm" variant="ghost">
            {english ? "Reload chart" : "Recargar gráfica"}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
