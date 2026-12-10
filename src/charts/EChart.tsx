import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, BoxplotChart, HeatmapChart, LineChart, ScatterChart, SankeyChart, TreemapChart } from "echarts/charts";
import {
  DataZoomComponent, GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, TitleComponent,
  TooltipComponent, VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer, SVGRenderer } from "echarts/renderers";
import type { EChartsCoreOption } from "echarts/core";

echarts.use([
  BarChart, LineChart, ScatterChart, SankeyChart, TreemapChart, HeatmapChart, BoxplotChart,
  GridComponent, TooltipComponent, LegendComponent, VisualMapComponent, MarkLineComponent, MarkAreaComponent,
  DataZoomComponent, TitleComponent, SVGRenderer, CanvasRenderer,
]);

export const THEME = {
  color: ["#79B7A3", "#6B91BF", "#D5B56D", "#CB846B", "#A8ADB4", "#4E7A6C", "#3F5B80"],
  backgroundColor: "transparent",
  textStyle: { fontFamily: "IBM Plex Sans, system-ui, sans-serif", color: "#cfcdc6", fontSize: 12 },
  grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#3a3f45" } }, axisTick: { show: false },
    axisLabel: { color: "#A8ADB4", hideOverlap: true }, splitLine: { show: false },
  },
  valueAxis: {
    axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: "#A8ADB4", hideOverlap: true },
    splitLine: { lineStyle: { color: "#24282d" } }, nameTextStyle: { color: "#A8ADB4" },
  },
  legend: { type: "scroll", textStyle: { color: "#cfcdc6" }, icon: "rect", itemWidth: 12, itemHeight: 8, pageIconColor: "#A8ADB4", pageTextStyle: { color: "#A8ADB4" } },
  tooltip: {
    backgroundColor: "#191C20", borderColor: "#2f343a", textStyle: { color: "#F5F4F0", fontSize: 12 },
    extraCssText: "box-shadow:none;border-radius:3px;",
  },
};
echarts.registerTheme("atlas", THEME);

export type EChartHandle = { exportImage: (type: "png" | "svg", name: string) => void };

type Props = { option: EChartsCoreOption; height?: number; ariaLabel: string; onClick?: (p: any) => void };

export const EChart = forwardRef<EChartHandle, Props>(function EChart({ option, height = 360, ariaLabel, onClick }, ref) {
  const el = useRef<HTMLDivElement>(null);
  const inst = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const c = echarts.init(el.current, "atlas", { renderer: "svg" });
    inst.current = c;
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      c.dispose();
      inst.current = null;
    };
  }, []);

  useEffect(() => {
    inst.current?.setOption({ animation: !window.matchMedia("(prefers-reduced-motion: reduce)").matches, ...option }, true);
  }, [option]);

  useEffect(() => {
    const c = inst.current;
    if (!c || !onClick) return;
    c.on("click", onClick);
    return () => {
      c.off("click", onClick);
    };
  }, [onClick]);

  useImperativeHandle(ref, () => ({
    exportImage(type, name) {
      const c = inst.current;
      if (!c) return;
      let url: string;
      if (type === "svg") {
        url = c.getDataURL({ type: "svg" });
      } else {
        const tmp = document.createElement("div");
        tmp.style.cssText = `width:${el.current!.clientWidth}px;height:${height}px;position:fixed;left:-9999px`;
        document.body.appendChild(tmp);
        const off = echarts.init(tmp, "atlas", { renderer: "canvas" });
        off.setOption({ ...(c.getOption() as object), animation: false });
        url = off.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: "#111315" });
        off.dispose();
        tmp.remove();
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name}.${type}`;
      a.click();
    },
  }));

  return <div ref={el} role="img" aria-label={ariaLabel} style={{ width: "100%", height }} />;
});
