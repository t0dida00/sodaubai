import { describe, expect, it } from "vitest";
import {
  CHART_COLORS,
  OTHER_COLOR,
  OTHER_LABEL,
  SLICE_COLORS,
  activityOption,
  viewsOption,
  tagsOption,
  toSlices,
  topicsOption,
} from "./dashboard-charts";

const days = [
  { date: "2026-12-05", newPosts: 3, published: 2, searches: 24, views: 48 },
  { date: "2026-12-06", newPosts: 24, published: 20, searches: 99, views: 198 },
];

// The options are plain objects; read them loosely
type Loose = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

describe("dashboard chart options", () => {
  it("activity: two lines on one axis with fixed colors, days as dd/mm, a crosshair tooltip", () => {
    const o = activityOption(days) as Loose;
    expect(o.xAxis.data).toEqual(["05/12", "06/12"]);
    expect(Array.isArray(o.yAxis)).toBe(false);
    expect(o.series.map((s: Loose) => [s.name, s.color, s.data])).toEqual([
      ["New posts", CHART_COLORS.newPosts, [3, 24]],
      ["Published", CHART_COLORS.brand, [2, 20]],
    ]);
    expect(o.tooltip.trigger).toBe("axis");
    const html = o.tooltip.formatter([
      { axisValue: "06/12", value: 24, seriesName: "New posts", color: CHART_COLORS.newPosts },
      { axisValue: "06/12", value: 1200, seriesName: "Published", color: CHART_COLORS.brand },
    ]);
    expect(html).toContain("06/12");
    expect(html).toContain("<b style=\"font-variant-numeric:tabular-nums\">1,2K</b>");
  });

  it("views: one area line, no legend", () => {
    const o = viewsOption(days) as Loose;
    expect(o.legend).toBeUndefined();
    expect(o.series).toHaveLength(1);
    expect(o.series[0].name).toBe("Views");
    expect(o.series[0].data).toEqual([48, 198]);
    expect(o.series[0].areaStyle).toBeDefined();
  });

  it("topics: a donut labeled in Vietnamese, biggest first, counts in the legend", () => {
    const o = topicsOption([
      { value: "am-thuc", count: 4 },
      { value: "lua-dao", count: 9 },
    ]) as Loose;
    expect(o.series[0].type).toBe("pie");
    expect(o.series[0].data.map((d: Loose) => [d.name, d.value, d.itemStyle.color])).toEqual([
      ["Lừa đảo", 9, SLICE_COLORS[0]],
      ["Ẩm thực", 4, SLICE_COLORS[1]],
    ]);
    expect(o.legend.formatter("Lừa đảo")).toBe("{name|Lừa đảo}{count|9}");
  });

  it("tags: same donut, labels written #tag", () => {
    const o = tagsOption([{ value: "spa", count: 3 }]) as Loose;
    expect(o.series[0].data[0].name).toBe("#spa");
  });
});

describe("toSlices", () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `t${i}`, count: 20 - i }));

  it("keeps up to six items, the sixth in gray", () => {
    const slices = toSlices(items(6));
    expect(slices).toHaveLength(6);
    expect(slices[5]).toMatchObject({ label: "t5", color: OTHER_COLOR });
    expect(slices[5].folded).toBeUndefined();
  });

  it("folds the tail beyond five items into Other", () => {
    const slices = toSlices(items(8));
    expect(slices.map((s) => s.label)).toEqual(["t0", "t1", "t2", "t3", "t4", OTHER_LABEL]);
    expect(slices[5]).toMatchObject({ count: 15 + 14 + 13, color: OTHER_COLOR, folded: ["t5", "t6", "t7"] });
  });
});
