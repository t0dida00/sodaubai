import type { EChartsCoreOption } from "echarts/core";
import { CATEGORY_LABEL } from "@/lib/constants";
import { formatCount, formatDayMonth } from "@/lib/format";
import type { DayActivity, ValueCount } from "@/types/admin";
import type { Category } from "@/types/post";

/*
 * ECharts options of the dashboard charts. Pure functions, so they are unit tested; the components only render them.
 *
 * Text uses `fontFamily: "inherit"`: with the SVG renderer the labels then take the page font (Be Vietnam Pro).
 *
 * ECharts cannot read CSS variables, so the colors are repeated here from the @theme tokens in app/globals.css (keep
 * them in step). The two series colors were checked with the dataviz palette validator (light surface): contrast
 * ≥ 3:1, color-blind ΔE 24.
 */
export const CHART_COLORS = {
  ink: "#222222",
  muted: "#5c5c5c",
  line: "#e6e6e6",
  lineStrong: "#8c8c8c",
  /** New posts: categorical blue. */
  newPosts: "#257de0",
  /** Published posts, searches, topics: the brand green. */
  brand: "#15803d",
};

export const SERIES_LABEL = { newPosts: "New posts", published: "Published", searches: "Searches", views: "Views" } as const;

const text = { color: CHART_COLORS.muted, fontSize: 12 };

/** Tooltip box: white, thin border, ink text, like the rest of the admin. */
const tooltipBase = {
  backgroundColor: "#ffffff",
  borderColor: CHART_COLORS.line,
  borderWidth: 1,
  padding: [8, 10],
  textStyle: { color: CHART_COLORS.ink, fontSize: 13 },
  extraCssText: "box-shadow: 0 4px 12px rgb(0 0 0 / 0.08); border-radius: 8px;",
};

/** One tooltip line: swatch, value first (bold), then the series name. Values and names are ours, never user input. */
const tooltipRow = (color: string, value: number, name: string) =>
  `<div style="display:flex;align-items:center;gap:6px;line-height:20px">` +
  `<span style="width:8px;height:8px;border-radius:2px;background:${color}"></span>` +
  `<b style="font-variant-numeric:tabular-nums">${formatCount(value)}</b> <span style="color:${CHART_COLORS.muted}">${name}</span></div>`;

interface AxisParam {
  axisValue: string;
  value: number;
  seriesName: string;
  color: string;
}

const axisTooltip = (params: AxisParam | AxisParam[]) => {
  const list = Array.isArray(params) ? params : [params];
  return (
    `<div style="margin-bottom:2px;color:${CHART_COLORS.muted}">${list[0]?.axisValue ?? ""}</div>` +
    list.map((p) => tooltipRow(p.color, p.value, p.seriesName)).join("")
  );
};

const categoryAxis = (days: DayActivity[]) => ({
  type: "category",
  boundaryGap: false,
  data: days.map((d) => formatDayMonth(d.date)),
  axisLine: { lineStyle: { color: CHART_COLORS.line } },
  axisTick: { show: false },
  axisLabel: { ...text, hideOverlap: true },
});

const valueAxis = {
  type: "value",
  minInterval: 1,
  axisLabel: text,
  splitLine: { lineStyle: { color: CHART_COLORS.line } },
};

const line = (name: string, color: string, data: number[], area = false) => ({
  name,
  type: "line",
  data,
  color,
  lineStyle: { width: 2 },
  symbol: "circle",
  symbolSize: 8,
  showSymbol: false,
  emphasis: { focus: "none", scale: false },
  areaStyle: area ? { color, opacity: 0.1 } : undefined,
});

/** New posts vs published posts per day: two lines on one axis (same unit), legend + crosshair tooltip. */
export function activityOption(days: DayActivity[], fontFamily = "inherit"): EChartsCoreOption {
  return {
    textStyle: { fontFamily },
    animationDuration: 300,
    grid: { left: 4, right: 12, top: 40, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      icon: "roundRect",
      itemWidth: 12,
      itemHeight: 4,
      itemGap: 20,
      textStyle: { color: CHART_COLORS.ink, fontSize: 13 },
    },
    tooltip: {
      ...tooltipBase,
      trigger: "axis",
      axisPointer: { type: "line", lineStyle: { color: CHART_COLORS.lineStrong, width: 1 } },
      formatter: axisTooltip,
    },
    xAxis: categoryAxis(days),
    yAxis: valueAxis,
    series: [
      line(SERIES_LABEL.newPosts, CHART_COLORS.newPosts, days.map((d) => d.newPosts)),
      line(SERIES_LABEL.published, CHART_COLORS.brand, days.map((d) => d.published)),
    ],
  };
}

/** Views of the post pages per day: one line with a light area; the section title names it, so no legend. */
export function viewsOption(days: DayActivity[], fontFamily = "inherit"): EChartsCoreOption {
  return {
    textStyle: { fontFamily },
    animationDuration: 300,
    grid: { left: 4, right: 8, top: 12, bottom: 4, containLabel: true },
    tooltip: {
      ...tooltipBase,
      trigger: "axis",
      axisPointer: { type: "line", lineStyle: { color: CHART_COLORS.lineStrong, width: 1 } },
      formatter: axisTooltip,
    },
    xAxis: categoryAxis(days),
    yAxis: { ...valueAxis, splitNumber: 3 },
    series: [line(SERIES_LABEL.views, CHART_COLORS.brand, days.map((d) => d.views), true)],
  };
}

export const topicLabel = (value: string) => CATEGORY_LABEL[value as Category] ?? value;

/**
 * Slice colors of the share charts, in fixed order (categorical slots 1–5 of the dataviz palette, validated on the
 * light surface; adjacent color-blind ΔE ≥ 11.8). "Other" is a neutral gray. Several slots are under 3:1 against
 * white, so every slice is also named with its count in the legend and in the "Show data" table.
 */
export const SLICE_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"];
export const OTHER_COLOR = "#b3b3b3";
export const OTHER_LABEL = "Other";

export interface Slice {
  label: string;
  count: number;
  color: string;
  /** For "Other": the labels folded into it. */
  folded?: string[];
}

/** Biggest first; beyond SLICE_COLORS.length + 1 items the tail folds into one gray "Other" slice. */
export function toSlices(items: { label: string; count: number }[]): Slice[] {
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const max = SLICE_COLORS.length;
  if (sorted.length <= max + 1) {
    return sorted.map((i, n) => ({ ...i, color: n < max ? SLICE_COLORS[n] : OTHER_COLOR }));
  }
  const tail = sorted.slice(max);
  return [
    ...sorted.slice(0, max).map((i, n) => ({ ...i, color: SLICE_COLORS[n] })),
    {
      label: OTHER_LABEL,
      count: tail.reduce((n, i) => n + i.count, 0),
      color: OTHER_COLOR,
      folded: tail.map((i) => i.label),
    },
  ];
}

/** Donut + legend on its right, each legend row "name … count". Pixel geometry, so it reads the same at any width. */
export function shareOption(items: { label: string; count: number }[], unit: string, fontFamily = "inherit"): EChartsCoreOption {
  const slices = toSlices(items);
  const countOf = new Map(slices.map((s) => [s.label, s.count]));
  return {
    textStyle: { fontFamily },
    animationDuration: 300,
    tooltip: {
      ...tooltipBase,
      trigger: "item",
      formatter: (p: { name: string; value: number; color: string; data: { folded?: string[] } }) =>
        tooltipRow(p.color, p.value, `${unit} · ${p.name}`) +
        (p.data.folded ? `<div style="color:${CHART_COLORS.muted};max-width:200px;white-space:normal">${p.data.folded.join(", ")}</div>` : ""),
    },
    legend: {
      orient: "vertical",
      left: 168,
      top: "middle",
      icon: "roundRect",
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 10,
      selectedMode: false,
      formatter: (name: string) => `{name|${name}}{count|${formatCount(countOf.get(name) ?? 0)}}`,
      textStyle: {
        rich: {
          name: { color: CHART_COLORS.ink, fontSize: 13, width: 110 },
          count: { ...text, fontSize: 13, width: 28, align: "right" },
        },
      },
    },
    series: [
      {
        name: unit,
        type: "pie",
        center: [76, "50%"],
        radius: [44, 72],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: "#ffffff", borderWidth: 2, borderRadius: 4 },
        emphasis: { scale: true, scaleSize: 4 },
        data: slices.map((s) => ({ name: s.label, value: s.count, itemStyle: { color: s.color }, folded: s.folded })),
      },
    ],
  };
}

/** Hot topics, labeled in Vietnamese. */
export const topicItems = (topics: ValueCount[]) => topics.map((t) => ({ label: topicLabel(t.value), count: t.count }));
export const topicsOption = (topics: ValueCount[]) => shareOption(topicItems(topics), "posts");

/** Hot tags, written "#tag". */
export const tagLabel = (value: string) => `#${value}`;
export const tagItems = (tags: ValueCount[]) => tags.map((t) => ({ label: tagLabel(t.value), count: t.count }));
export const tagsOption = (tags: ValueCount[]) => shareOption(tagItems(tags), "posts");
