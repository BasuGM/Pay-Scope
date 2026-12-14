"use client";

import { useEffect, useRef } from "react";
import type { ECharts } from "echarts/core";
import { formatInr } from "@/lib/format/inr";
import { usePayScope } from "@/store/use-payscope";

export interface FlowLink {
  from: string;
  to: string;
  paise: number;
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function FlowChart({ links, label }: { links: FlowLink[]; label: string }) {
  const node = useRef<HTMLDivElement>(null);
  const theme = usePayScope((state) => state.theme);
  const signature = links.map((link) => `${link.from}>${link.to}:${link.paise}`).join("|");

  useEffect(() => {
    const snapshot = links;
    const bag = { dead: false, chart: null as ECharts | null, observer: null as ResizeObserver | null };
    const host = node.current;
    if (!host || snapshot.length === 0) return;
    void (async () => {
      const echarts = await import("echarts/core");
      const { SankeyChart } = await import("echarts/charts");
      const { TooltipComponent } = await import("echarts/components");
      const { CanvasRenderer } = await import("echarts/renderers");
      echarts.use([SankeyChart, TooltipComponent, CanvasRenderer]);
      if (bag.dead || !node.current) return;
      const instance = echarts.init(node.current, undefined, { renderer: "canvas" });
      bag.chart = instance;
      bag.observer = new ResizeObserver(() => instance.resize());
      bag.observer.observe(node.current);
      const names = Array.from(new Set(snapshot.flatMap((link) => [link.from, link.to])));
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      instance.setOption({
        animation: !reduced,
        tooltip: {
          trigger: "item",
          formatter: (item: { data?: { value?: number; name?: string }; name?: string }) => {
            const value = item.data?.value;
            const name = item.name || item.data?.name || "";
            return value ? `${name}<br/>${formatInr(value * 100)}` : name;
          },
        },
        series: [{
          type: "sankey",
          data: names.map((name) => ({ name })),
          links: snapshot.map((link) => ({ source: link.from, target: link.to, value: link.paise / 100 })),
          nodeWidth: 12,
          nodeGap: 14,
          draggable: false,
          label: { color: token("--ink"), fontFamily: "Inter, sans-serif", fontSize: 12 },
          lineStyle: { color: "gradient", opacity: 0.35, curveness: 0.45 },
          itemStyle: { color: token("--ink"), borderColor: token("--border") },
          emphasis: { focus: "adjacency" },
        }],
      }, true);
    })();
    return () => {
      bag.dead = true;
      bag.observer?.disconnect();
      bag.chart?.dispose();
    };
    // signature is the content key for this render's links
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, theme]);

  if (links.length === 0) return <p className="quiet">Add an amount to draw the flow.</p>;
  return <div ref={node} className="chart-frame" role="img" aria-label={label} />;
}
