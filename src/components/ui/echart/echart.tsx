"use client";

import type { EChartsCoreOption, EChartsType } from "echarts/core";
import { useEffect, useRef } from "react";

type EChartsModule = typeof import("echarts/core");

let loading: Promise<EChartsModule> | null = null;

/**
 * Loads only the ECharts parts the app uses (line and pie charts, grid, tooltip, legend, SVG renderer), once, on the
 * client: charts never block the first paint and the library stays out of pages without charts.
 */
function loadECharts() {
  loading ??= Promise.all([
    import("echarts/core"),
    import("echarts/charts"),
    import("echarts/components"),
    import("echarts/renderers"),
  ]).then(([core, charts, components, renderers]) => {
    core.use([
      charts.LineChart,
      charts.PieChart,
      components.GridComponent,
      components.TooltipComponent,
      components.LegendComponent,
      renderers.SVGRenderer,
    ]);
    return core;
  });
  return loading;
}

/**
 * An ECharts chart that fills its container's width and follows its resizes. `label` describes the chart for screen
 * readers; the numbers themselves should also be offered as a table next to it (see the dashboard).
 * `option` should be memoized: a new object re-renders the chart.
 */
export function EChart({
  option,
  label,
  height = 240,
  className = "",
}: {
  option: EChartsCoreOption;
  label: string;
  height?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType | null>(null);

  // ECharts measures label widths itself: give it the page's real font, or long labels get clipped
  const apply = (o: EChartsCoreOption) => {
    if (!chart.current || !ref.current) return;
    const fontFamily = getComputedStyle(ref.current).fontFamily;
    const textStyle = { ...(o.textStyle as object | undefined), fontFamily };
    chart.current.setOption({ ...o, textStyle }, { notMerge: true });
  };

  // Create the chart once, dispose it on unmount
  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    loadECharts().then((echarts) => {
      const el = ref.current;
      if (cancelled || !el) return;
      chart.current = echarts.init(el, null, { renderer: "svg" });
      observer = new ResizeObserver(() => chart.current?.resize());
      observer.observe(el);
      apply(option);
    });
    return () => {
      cancelled = true;
      observer?.disconnect();
      chart.current?.dispose();
      chart.current = null;
    };
    // The option is applied by the effect below after the first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apply(option);
  }, [option]);

  return <div ref={ref} role="img" aria-label={label} style={{ height }} className={`w-full ${className}`} />;
}
