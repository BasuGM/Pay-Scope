"use client";

import { useEffect, useRef } from "react";
import type { ECharts } from "echarts/core";
import { formatCompactInr, formatInr } from "@/lib/format/inr";
import { usePayScope } from "@/store/use-payscope";

export interface TrendSeries {
  name: string;
  values: number[];
  kind?: "bar" | "line";
  stack?: string;
  dashed?: boolean;
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function TrendChart({
  label,
  categories,
  series,
}: {
  label: string;
  categories: string[];
  series: TrendSeries[];
}) {
  const node = useRef<HTMLDivElement>(null);
  const theme = usePayScope((state) => state.theme);
  const signature = `${categories.join(",")}|${series.map((item) => `${item.name}:${item.kind ?? "line"}:${item.stack ?? ""}:${item.dashed ? 1 : 0}:${item.values.join(",")}`).join(";")}`;

  useEffect(() => {
    const snapshot = { categories, series };
    const bag = { dead: false, chart: null as ECharts | null, observer: null as ResizeObserver | null };
    if (!node.current || snapshot.series.every((item) => item.values.length === 0)) return;
    void (async () => {
      const echarts = await import("echarts/core");
      const { BarChart, LineChart } = await import("echarts/charts");
      const { GridComponent, TooltipComponent, LegendComponent } = await import("echarts/components");
      const { CanvasRenderer } = await import("echarts/renderers");
      echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);
      if (bag.dead || !node.current) return;
      const instance = echarts.init(node.current, undefined, { renderer: "canvas" });
      bag.chart = instance;
      bag.observer = new ResizeObserver(() => instance.resize());
      bag.observer.observe(node.current);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const ink = token("--ink");
      const muted = token("--muted-ink");
      const positive = token("--positive");
      instance.setOption({
        animation: !reduced,
        color: [ink, positive, muted],
        grid: { left: 8, right: 8, top: 32, bottom: 28, containLabel: true },
        legend: { textStyle: { color: muted, fontFamily: "Inter, sans-serif" }, top: 0 },
        tooltip: {
          trigger: "axis",
          formatter: (items: Array<{ seriesName?: string; data?: number }>) =>
            items.map((item) => `${item.seriesName}: ${formatInr(Number(item.data) * 100)}`).join("<br/>"),
        },
        xAxis: { type: "category", data: snapshot.categories, axisLabel: { color: muted, fontFamily: "Inter, sans-serif" }, axisLine: { lineStyle: { color: token("--border") } } },
        yAxis: {
          type: "value",
          axisLabel: { color: muted, formatter: (value: number) => formatCompactInr(value * 100) },
          splitLine: { lineStyle: { color: token("--border") } },
        },
        series: snapshot.series.map((item) => ({
          name: item.name,
          type: item.kind ?? "line",
          stack: item.stack,
          data: item.values.map((value) => value / 100),
          smooth: false,
          showSymbol: false,
          lineStyle: item.dashed ? { type: "dashed", width: 2 } : { width: 2 },
        })),
      });
    })();
    return () => {
      bag.dead = true;
      bag.observer?.disconnect();
      bag.chart?.dispose();
    };
    // signature is the content key for this render's series
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, theme]);

  return <div ref={node} className="chart-frame" role="img" aria-label={label} />;
}
