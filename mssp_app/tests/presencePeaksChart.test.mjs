import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPeaksGeometry,
  createSecretTapGesture,
} from "../public/js/community/presencePeaksChart.js";

test("secret tap gesture unlocks after five quick taps and resets on gaps", () => {
  let now = 1_000;
  const tap = createSecretTapGesture({
    tapsRequired: 5,
    gapMs: 650,
    now: () => now,
  });

  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), true);

  now += 100;
  assert.equal(tap(), false);
  now += 800;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), false);
  now += 100;
  assert.equal(tap(), true);
});

test("peaks geometry builds a rising polyline and area path", () => {
  const geometry = buildPeaksGeometry([
    { day: "2026-07-21", peak: 74 },
    { day: "2026-07-22", peak: 84 },
    { day: "2026-07-23", peak: 40 },
  ], { width: 220, height: 72, pad: 10, peak: 87 });

  assert.equal(geometry.max, 84);
  assert.equal(geometry.dots.length, 3);
  assert.ok(geometry.points.includes(","));
  assert.ok(geometry.area.startsWith("M "));
  assert.ok(geometry.area.endsWith("Z"));
  assert.ok(geometry.dots[1].y < geometry.dots[0].y);
  assert.ok(geometry.dots[2].y > geometry.dots[1].y);
  assert.deepEqual(geometry.ticks.map(({ value }) => value), [0, 50, 100]);
  assert.equal(geometry.ticks[0].y, geometry.plot.bottom);
  assert.equal(geometry.ticks.at(-1).y, geometry.plot.top);
  assert.deepEqual(geometry.labels.map((label) => label.text), ["7/21", "7/22", "7/23"]);
});

test("visitors and peaks share calendar dates while using separate count scales", () => {
  const graph = buildPeaksGeometry([
    { day: "2026-07-22", peak: 87 },
    { day: "2026-07-24", peak: 52 },
  ], {
    visitors: [
      { day: "2026-07-21", visitors: 300 },
      { day: "2026-07-23", visitors: 720 },
      { day: "2026-07-24", visitors: 400 },
    ],
  });

  assert.deepEqual(graph.ticks.map(({ value }) => value), [0, 50, 100]);
  assert.deepEqual(graph.visitors.ticks.map(({ value }) => value), [0, 50, 200, 720]);
  assert.deepEqual(graph.labels.map(({ text }) => text), ["7/21", "7/22", "7/23", "7/24"]);
  assert.equal(graph.dots[0].day, "2026-07-22");
  assert.equal(graph.dots[0].x, graph.visitors.dots[1].x);
  assert.equal(graph.visitors.dots[1].y, graph.plot.bottom);
  assert.equal(graph.dots[1].y, graph.plot.bottom);
});

test("visitor spikes leave room to read normal days without clipping the record", () => {
  const graph = buildPeaksGeometry([], {
    visitors: [
      { day: "2026-07-21", visitors: 983 },
      { day: "2026-07-22", visitors: 1128 },
      { day: "2026-07-23", visitors: 83 },
      { day: "2026-07-24", visitors: 105 },
    ],
  });
  const { dots, ticks } = graph.visitors;
  const { top, bottom } = graph.plot;
  const height = bottom - top;
  assert.deepEqual(ticks.map(({ value }) => value), [0, 60, 300, 1200]);
  assert.ok(dots[1].y >= top && dots[1].y < top + height * 0.05);
  assert.ok(dots[2].y < bottom - height * 0.35);
  assert.ok(dots[3].y < dots[2].y);
  assert.deepEqual(dots.map(({ peak }) => peak), [983, 1128, 83, 105]);
});
