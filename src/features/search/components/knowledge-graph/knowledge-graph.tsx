"use client";

import { useMemo, type CSSProperties } from "react";
import Link from "next/link";
import { CATEGORY_LABEL } from "@/lib/constants";
import { searchHref } from "@/lib/search-params";
import type { MetaResponse, TrackedGroup } from "@/types/post";
import { GroupLogo } from "@/components/ui/group-logo";

/**
 * The hero's picture: what the site holds, as a cloud of dots. A big dot is a source — one of the groups or pages
 * being followed — and the small dots around it are the tags its posts fall under, written as "#tag". Lines run
 * between the sources.
 *
 * Positions come from a seeded sequence, never Math.random, so the server and the client draw the same cloud. A site
 * with no channel yet falls back to sample sources and the whole topic list, so the hero is never half empty; those
 * sample dots are not clickable and are marked as such.
 */

/** Box the cloud is drawn in; the SVG scales it to whatever width the column has. */
const W = 900;
const H = 740;

/** Most sources drawn, and most tags in the whole cloud. */
const MAX_SOURCES = 20;
const MAX_TAGS = 30;

/** How many sources fit on one ring before another ring is opened further out. */
const SOURCES_PER_RING = 7;

/** Unnamed dots, to give the cloud body. */
const DUST = 150;

/** Sources shown while the site has no channel yet: plain kinds of page, not real names. */
const SAMPLE_SOURCES = ["Group review", "Page cộng đồng", "Group mua bán", "Group cư dân", "Page tin tức"];

/*
 * Coordinates are rounded to two decimals before they reach an attribute. The generator is deterministic, but a
 * raw `Math.cos` result carries 17 significant digits, and Node and the browser do not always print such a number
 * the same way ("355.15634358778664" against "355.1563435877867"). React compares those as strings, so the page
 * hydrated with a mismatch on the graph's circles and lines. Two decimals are far finer than a pixel here.
 */
const round = (n: number) => Math.round(n * 100) / 100;

/** A small deterministic generator: the same seed always gives the same cloud. */
function seeded(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** A source carries its avatar so the dot can show the group's own picture instead of a plain mark. */
type SourceInput = { key: string; name: string; href?: string; logo?: string | null; fallbackLogo?: string };
type Source = SourceInput & { x: number; y: number };
type Tag = { key: string; label: string; href?: string; x: number; y: number; r: number; lit: boolean };

function cloud(sources: SourceInput[], tags: { key: string; label: string; href?: string }[]) {
  const rand = seeded(sources.length * 7919 + tags.length * 104729 + 17);

  /*
   * Sources sit on rings around the middle, pushed in and out a little so they do not read as a circle. One ring
   * holds SOURCES_PER_RING of them and the next opens further out: twenty on a single ring would stand about 18
   * degrees apart, far too close for their names.
   */
  const rings = Math.ceil(sources.length / SOURCES_PER_RING);
  const placed: Source[] = [];
  sources.forEach((s, i) => {
    const ring = Math.floor(i / SOURCES_PER_RING);
    const onRing = Math.min(SOURCES_PER_RING, sources.length - ring * SOURCES_PER_RING);
    const seat = i % SOURCES_PER_RING;
    // Each ring is turned a little against the one inside it, so the sources do not line up into spokes
    const angle = ((seat + ring * 0.5) / onRing) * Math.PI * 2 - Math.PI / 2 + rand() * 0.3;
    // The innermost ring is the tightest; every further one steps outwards, sharing the room that is left
    let radius = rings === 1 ? 210 + rand() * 90 : 130 + (ring * 190) / (rings - 1) + rand() * 50;

    /*
     * A source carries an avatar with its name under it, about 112 wide and 56 tall here. Rings alone do not keep
     * that much clear once there are many of them, so a source landing on one already placed is pushed further out
     * until it clears, the same way a tag is.
     */
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries++) {
      x = round(Math.max(110, Math.min(W - 110, W / 2 + Math.cos(angle) * radius)));
      y = round(Math.max(60, Math.min(H - 60, H / 2 + Math.sin(angle) * radius * 0.95)));
      if (!placed.some((p) => Math.abs(p.x - x) < 114 && Math.abs(p.y - y) < 58)) break;
      radius += 30;
    }
    placed.push({ ...s, x, y });
  });

  /*
   * Tags are dealt out around the sources in turn, so every source gets a halo of them. Within one source the
   * angles are spread evenly rather than drawn at random, and a tag that still lands on top of one already placed
   * is pushed further out until it clears — otherwise two labels print over each other and neither can be read.
   */
  // The sources are placed already: start the clash list with them, so no tag label lands on a source's name
  const placedTags: Tag[] = [];
  const taken = placed.map((s) => ({ x: s.x, y: s.y }));
  const perSource = Math.ceil(tags.length / placed.length);
  tags.forEach((t, i) => {
    const owner = placed[i % placed.length];
    const ring = Math.floor(i / placed.length);
    // Spread around the circle, each ring offset so rings do not line up into spokes
    const angle = ((ring + rand() * 0.6) / perSource) * Math.PI * 2 + (i % placed.length) * 1.1;
    let distance = 76 + ring * 30;

    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 14; tries++) {
      x = round(Math.max(70, Math.min(W - 70, owner.x + Math.cos(angle) * distance)));
      y = round(Math.max(20, Math.min(H - 20, owner.y + Math.sin(angle) * distance * 0.9)));
      // A label is about 110 wide and 22 tall in these coordinates; keep that much clear of every other
      const clash = taken.some((p) => Math.abs(p.x - x) < 112 && Math.abs(p.y - y) < 24);
      if (!clash) break;
      distance += 26;
    }

    taken.push({ x, y });
    placedTags.push({
      ...t,
      x,
      y,
      r: rand() < 0.3 ? 5 : 4,
      // The first tag of each source is lit, so the picture has a few points of colour
      lit: i < placed.length,
    });
  });

  // Dust: dots with no name, to give the cloud body
  const dust = Array.from({ length: DUST }, () => {
    const owner = placed[Math.floor(rand() * placed.length)];
    const angle = rand() * Math.PI * 2;
    const distance = 40 + rand() * 230;
    return {
      x: round(Math.max(6, Math.min(W - 6, owner.x + Math.cos(angle) * distance))),
      y: round(Math.max(6, Math.min(H - 6, owner.y + Math.sin(angle) * distance * 0.9))),
      r: rand() < 0.2 ? 2.5 : 1.5,
    };
  });

  // Lines between the sources, each to the next two around the ring
  const links: Line[] = [];
  placed.forEach((a, i) => {
    links.push(timed({ a, b: placed[(i + 1) % placed.length] }, rand));
    if (placed.length > 3) links.push(timed({ a, b: placed[(i + 2) % placed.length] }, rand));
  });

  // A thread from each source to the tags it holds
  const threads = placedTags.map((t, i) => timed({ a: placed[i % placed.length], b: t }, rand));

  return { sources: placed, tags: placedTags, dust, links, threads };
}

type Line = { a: { x: number; y: number }; b: { x: number; y: number }; dur: string; delay: string; len: number };

/**
 * Gives a line its own rhythm: a duration between 5 and 11 seconds and a delay anywhere inside it, so the lines
 * draw and fade out of step with one another instead of pulsing together.
 */
function timed(line: { a: { x: number; y: number }; b: { x: number; y: number } }, rand: () => number): Line {
  const dur = 5 + rand() * 6;
  return {
    ...line,
    len: Math.round(Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y)),
    dur: `${dur.toFixed(2)}s`,
    delay: `${(-rand() * dur).toFixed(2)}s`,
  };
}

/** The custom properties a line's animation reads: its own length, duration and offset into the cycle. */
function timing(l: Line): CSSProperties {
  return { "--len": l.len, "--dur": l.dur, "--delay": l.delay } as CSSProperties;
}

export function KnowledgeGraph({ data }: { data?: MetaResponse }) {
  const { sources, tags, dust, links, threads, sample } = useMemo(() => {
    const real = (data?.groups ?? []).slice(0, MAX_SOURCES);
    const sample = real.length === 0;

    const sourceList = sample
      ? SAMPLE_SOURCES.map((name, i) => ({ key: `s-${i}`, name }))
      : real.map((g) => ({
          key: g.id,
          name: g.name,
          href: searchHref({ q: g.name, range: "all" }),
          logo: g.logo,
          fallbackLogo: g.fallbackLogo,
        }));

    const topics = data?.topics ?? [];
    const tagList = (
      sample || topics.length === 0
        ? Object.entries(CATEGORY_LABEL).map(([value, label]) => ({ value, label }))
        : [...topics].sort((a, b) => b.count - a.count).map((t) => ({ value: t.value, label: CATEGORY_LABEL[t.value] }))
    )
      .slice(0, MAX_TAGS)
      .map((t) => ({
        key: t.value,
        label: t.label,
        // A sample cloud links nowhere: those topics may have no post behind them
        href: sample ? undefined : searchHref({ category: t.value as never, range: "all" }),
      }));

    return { ...cloud(sourceList, tagList), sample };
  }, [data]);

  return (
    // The inner box turns slowly; each label turns back the same amount so the words stay upright. The outer box
    // keeps its place in the layout and is what the screen-reader text and the tests hang off.
    <div className="w-full" data-graph>
      <div className="landing-spin relative w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden focusable="false">
        {/* Dust, then the threads from a source to its tags, then the lines between sources */}
        <g className="fill-bark/15">
          {dust.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.r} />
          ))}
        </g>
        {/* The threads keep drawing themselves, fading and drawing again, each on its own clock */}
        <g className="stroke-bark/12" strokeWidth={0.7}>
          {threads.map((t, i) => (
            <line key={i} x1={t.a.x} y1={t.a.y} x2={t.b.x} y2={t.b.y} className="landing-draw" style={timing(t)} />
          ))}
        </g>
        <g className="stroke-bark/30" strokeWidth={1}>
          {links.map((l, i) => (
            <line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} className="landing-draw" style={timing(l)} />
          ))}
        </g>
      </svg>

      {/* The named dots are HTML on top, so their labels stay crisp and can be links. They pop in one after another. */}
      <ul className="absolute inset-0">
        {/* The li places the dot and the span animates it, so the pop's transform does not undo the centring */}
        {tags.map((t, i) => (
          <li
            key={t.key}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${(t.x / W) * 100}%`, top: `${(t.y / H) * 100}%` }}
          >
            <span className="landing-pop block" style={{ "--delay": `${0.35 + i * 0.022}s` } as CSSProperties}>
              <span className="landing-spin-back block">
                <Dot label={`#${t.label}`} href={t.href} size="tag" lit={t.lit} />
              </span>
            </span>
          </li>
        ))}
        {sources.map((s, i) => (
          <li
            key={s.key}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${(s.x / W) * 100}%`, top: `${(s.y / H) * 100}%` }}
          >
            <span className="landing-pop block" style={{ "--delay": `${0.2 + i * 0.06}s` } as CSSProperties}>
              <span className="landing-spin-back block">
                <Dot
                  label={s.name}
                  href={s.href}
                  size="source"
                  group={s.logo !== undefined || s.fallbackLogo ? { name: s.name, logo: s.logo ?? null, fallbackLogo: s.fallbackLogo } : undefined}
                />
              </span>
            </span>
          </li>
        ))}
      </ul>
      </div>

      <p className="sr-only">
        {sample
          ? "Sơ đồ minh họa các nguồn tin và chủ đề; trang chưa theo dõi group nào."
          : `Sơ đồ: ${sources.length} nguồn tin và ${tags.length} chủ đề đang có bài.`}
      </p>
    </div>
  );
}

/** The avatar is the source's dot, so it is drawn big enough to read as one. */
const SOURCE_AVATAR = 40;

/** A named point of the cloud: a source's avatar with its name, or a tag's label. Without `href` it is not clickable (sample data). */
function Dot({
  label,
  href,
  size,
  lit = false,
  group,
}: {
  label: string;
  href?: string;
  size: "source" | "tag";
  lit?: boolean;
  /** A real channel: its avatar stands in for the dot, falling back to initials when it has no picture. */
  group?: Pick<TrackedGroup, "name" | "logo" | "fallbackLogo">;
}) {
  // A source carries its avatar; a tag is the written word alone, the lit ones in the accent colour
  const source = size === "source";
  // Only a source without an avatar still draws a mark; a tag is its label alone.
  const mark = "size-3.5 bg-bark";
  const text = source
    ? "text-[11px] font-semibold text-bark"
    : lit
      ? "text-[11px] font-medium text-flame-ink"
      : "text-[11px] text-bark-soft";

  /*
   * A source stacks: its avatar stands where the dot used to be and the name sits under it, centred and small, so
   * the picture reads as a cloud of faces rather than a row of words. A tag is its label on one line, with no mark
   * before it: "#tag" already says what it is.
   */
  const body = source ? (
    <span className="flex w-28 flex-col items-center gap-1">
      {group ? (
        <GroupLogo group={group} size={SOURCE_AVATAR} className="ring-2 ring-card" />
      ) : (
        <span aria-hidden className={`rounded-full ${mark}`} />
      )}
      <span className={`text-center leading-tight ${text}`}>{label}</span>
    </span>
  ) : (
    <span className={`block whitespace-nowrap ${text}`}>{label}</span>
  );

  if (!href) return <span className="block">{body}</span>;
  return (
    <Link href={href} className={`hover-patch block ${source ? "-m-1 p-1" : "-mx-1.5 px-1.5"}`}>
      {body}
    </Link>
  );
}
