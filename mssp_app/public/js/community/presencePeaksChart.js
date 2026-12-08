const DEFAULT_WIDTH = 320;
const DEFAULT_HEIGHT = 78;
const DEFAULT_PAD = 10;
const DAY_MS = 86_400_000;
const numberFormat = new Intl.NumberFormat("en-US");
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export function createPresencePeaksChart({
  root,
  fetchPeaks,
  fetchVisitors = async () => [],
  preferReducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true,
} = {}) {
  if (!root || typeof fetchPeaks !== "function") {
    throw new Error("Presence peaks chart requires root and fetchPeaks");
  }

  let open = false;
  let loading = false;
  let days = null;
  let allTimePeak = null;
  let visitorDays = null;
  let showVisitors = false;
  let geometry;
  let foreground;
  let summary = "";
  let selected = null;
  let pointer = null;

  const chart = root.querySelector("[data-peaks-chart]");
  const meta = root.querySelector("[data-peaks-meta]");
  if (!chart) throw new Error("Presence peaks chart requires [data-peaks-chart]");
  const selection = createSvgChild("g", { "pointer-events": "none", "aria-hidden": "true" });
  const marker = createSvgChild("circle", { class: "dawgs-peaks__dot", r: 3 });
  const valueLabel = createSvgChild("text", { class: "dawgs-peaks__value" });
  selection.append(marker, valueLabel);
  const dateLabel = root.ownerDocument.createElement("time");
  dateLabel.className = "dawgs-peaks__date";

  chart.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || pointIndex(event) === null) return;
    pointer = { id: event.pointerId, startX: event.clientX, scrubbing: false };
    chart.setPointerCapture(event.pointerId);
  });

  chart.addEventListener("pointermove", (event) => {
    if (pointer?.id !== event.pointerId) return;
    if (!pointer.scrubbing && Math.abs(event.clientX - pointer.startX) < 5) return;
    pointer.scrubbing = true;
    const index = pointIndex(event, { clamp: true });
    if (index !== null && index !== selected) select(index);
  });

  chart.addEventListener("pointerup", (event) => {
    if (pointer?.id !== event.pointerId) return;
    if (!pointer.scrubbing) {
      const index = pointIndex(event);
      select(index === selected ? null : index);
    }
    pointer = null;
  });

  chart.addEventListener("lostpointercapture", () => {
    pointer = null;
  });

  chart.addEventListener("keydown", (event) => {
    if (!open || !foreground?.dots.length) return;
    const last = foreground.dots.length - 1;
    const current = selected ?? last;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        select(Math.max(0, current - 1));
        break;
      case "ArrowRight":
      case "ArrowUp":
        select(Math.min(last, current + 1));
        break;
      case "Home":
        select(0);
        break;
      case "End":
        select(last);
        break;
      case "Enter":
      case " ":
        select(selected === null ? current : null);
        break;
      case "Escape":
        if (selected === null) return;
        select(null);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  chart.addEventListener("blur", () => {
    if (selected !== null) select(null);
  });
  root.ownerDocument.addEventListener("pointerdown", (event) => {
    if (selected !== null && !chart.contains(event.target)) select(null);
  });

  function isOpen() {
    return open;
  }

  async function toggle() {
    if (open) {
      close();
      return false;
    }
    return openPanel();
  }

  async function openPanel() {
    if (loading) return open;
    loading = true;
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    root.classList.add("is-loading");
    try {
      if (days === null || visitorDays === null) {
        const [peaks, visitors] = await Promise.allSettled([
          days === null ? fetchPeaks() : null,
          visitorDays === null ? fetchVisitors() : null,
        ]);
        if (days === null && peaks.status === "fulfilled") {
          days = peaks.value.days;
          allTimePeak = peaks.value.peak;
        }
        if (visitorDays === null && visitors.status === "fulfilled") visitorDays = visitors.value;
        if (days === null && visitorDays === null) throw new Error("No history available");
        geometry = buildPeaksGeometry(days, { peak: allTimePeak, visitors: visitorDays });
      }
      render();
      open = true;
      root.classList.add("is-open");
      if (!preferReducedMotion()) {
        requestAnimationFrame(() => root.classList.add("is-visible"));
      } else {
        root.classList.add("is-visible");
      }
      return true;
    } catch {
      if (!open) {
        root.hidden = true;
        root.setAttribute("aria-hidden", "true");
      }
      return false;
    } finally {
      loading = false;
      root.classList.remove("is-loading");
    }
  }

  function close() {
    open = false;
    if (selected !== null) select(null);
    pointer = null;
    root.classList.remove("is-open", "is-visible");
    root.setAttribute("aria-hidden", "true");
    if (preferReducedMotion()) {
      root.hidden = true;
      return;
    }
    window.setTimeout(() => {
      if (!open) root.hidden = true;
    }, 280);
  }

  function setShowVisitors(enabled) {
    if (showVisitors === enabled) return;
    showVisitors = enabled;
    if (open) render();
  }

  function render() {
    const visitorsActive = geometry.visitors.dots.length > 0 && (showVisitors || !geometry.dots.length);
    foreground = visitorsActive ? geometry.visitors : geometry;
    const { dots, ticks } = foreground;
    const { plot } = geometry;
    summary = dots.length
      ? `${numberFormat.format(dots.length)} ${dots.length === 1 ? "day" : "days"}`
      : "No peak history yet";
    if (meta) meta.textContent = summary;
    chart.setAttribute("aria-hidden", String(!dots.length));
    if (!dots.length) {
      chart.removeAttribute("tabindex");
      chart.replaceChildren();
      return;
    }

    chart.setAttribute("viewBox", `0 0 ${DEFAULT_WIDTH} ${DEFAULT_HEIGHT}`);
    chart.setAttribute("tabindex", "0");
    chart.dataset.metric = visitorsActive ? "visitors" : "online";
    chart.setAttribute("aria-label", visitorsActive ? "Daily new visitors on a compressed count scale" : "Daily peak concurrent users");
    chart.setAttribute("aria-valuemin", "1");
    chart.setAttribute("aria-valuemax", String(dots.length));
    const onlineLayer = createSeriesLayer(geometry, "online", visitorsActive);
    const visitorLayer = createSeriesLayer(geometry.visitors, "visitors", !visitorsActive);
    const layers = (visitorsActive ? [onlineLayer, visitorLayer] : [visitorLayer, onlineLayer]).filter(Boolean);
    chart.replaceChildren(
      ...layers,
      createSvgChild("path", {
        class: "dawgs-peaks__axis",
        d: `M ${plot.left} ${plot.top} V ${plot.bottom} ${ticks.map(({ y }) => `M ${plot.left - 3} ${y} h 3`).join(" ")}`,
      }),
      ...ticks.map(({ value, y }) => createSvgLabel(numberFormat.format(value), plot.left - 7, y + 3, "end")),
      ...geometry.labels.map(({ text, x }) => createSvgLabel(text, x, DEFAULT_HEIGHT - 2)),
    );
    select(null);
  }

  function pointIndex(event, { clamp = false } = {}) {
    const dots = foreground?.dots;
    if (!open || !dots?.length) return null;
    const matrix = chart.getScreenCTM();
    if (!matrix) return null;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const { left, right, top, bottom } = geometry.plot;
    if (!clamp && (x < left - 4 || x > right + 4 || y < top - 4 || y > bottom + 4)) return null;
    if (dots.length === 1) return 0;
    const first = dots[0].x;
    const last = dots.at(-1).x;
    if (!clamp && x < first - 4) return null;
    const fraction = Math.max(0, Math.min(1, (x - first) / (last - first)));
    return Math.round(fraction * (dots.length - 1));
  }

  function select(index) {
    selected = index;
    const count = foreground.dots.length;
    chart.setAttribute("aria-valuenow", String(index === null ? count : index + 1));
    if (index === null) {
      selection.remove();
      if (meta) meta.textContent = summary;
      chart.setAttribute("aria-valuetext", "Use the arrow keys to inspect the history.");
      return;
    }

    const { x, y, peak, day } = foreground.dots[index];
    const { left, right, top } = geometry.plot;
    const amount = numberFormat.format(peak);
    dateLabel.dateTime = day;
    dateLabel.textContent = dateFormat.format(Date.parse(day));
    const unit = foreground === geometry.visitors
      ? (peak === 1 ? "new visitor" : "new visitors")
      : "online";
    marker.setAttribute("cx", x);
    marker.setAttribute("cy", y);
    valueLabel.textContent = amount;
    valueLabel.setAttribute("x", x);
    valueLabel.setAttribute("y", y - top >= 12 ? y - 8 : y + 16);
    valueLabel.setAttribute("text-anchor", x < left + 20 ? "start" : x > right - 20 ? "end" : "middle");
    if (!selection.parentNode) chart.append(selection);
    meta?.replaceChildren(dateLabel);
    chart.setAttribute("aria-valuetext", `${dateLabel.textContent}, ${amount} ${unit}`);
  }

  return { toggle, open: openPanel, close, isOpen, setShowVisitors };
}

export function buildPeaksGeometry(days, {
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  pad = DEFAULT_PAD,
  peak,
  visitors,
} = {}) {
  const peaks = normalizeDays(days, "peak");
  const newVisitors = normalizeDays(visitors, "visitors");
  const empty = { points: "", area: "", dots: [], ticks: [], max: 0 };
  const start = Math.min(peaks[0]?.index ?? Infinity, newVisitors[0]?.index ?? Infinity);
  const end = Math.max(peaks.at(-1)?.index ?? -Infinity, newVisitors.at(-1)?.index ?? -Infinity);
  if (start > end) return { ...empty, visitors: empty, labels: [] };

  const peakMax = peaks.reduce((max, entry) => Math.max(max, entry.count), 1);
  const visitorMax = newVisitors.reduce((max, entry) => Math.max(max, entry.count), 1);
  const peakScale = countScale(Math.max(peakMax, Number.isFinite(peak) ? peak : 0));
  const visitorScale = visitorCountScale(visitorMax);
  const largestCeiling = Math.max(peakScale.ceiling, visitorScale.ceiling);
  const left = pad + Math.max(17, numberFormat.format(largestCeiling).length * 5);
  const innerW = Math.max(width - left - pad - 4, 1);
  const innerH = Math.max(height - (pad * 2) - 6, 1);
  const bottom = pad + innerH;
  const xAt = (index) => left + (start === end ? 0.5 : (index - start) / (end - start)) * innerW;
  const labelDays = end - start < 4
    ? Array.from({ length: end - start + 1 }, (_, offset) => start + offset)
    : [start, Math.floor((start + end) / 2), end];
  const labels = labelDays.map((index) => ({ text: formatDayLabel(dayKey(index)), x: xAt(index) }));

  function buildSeries(entries, max, { values: tickValues, ratio }) {
    if (!entries.length) return empty;
    const values = new Map(entries.map(({ index, count }) => [index, count]));
    const firstDay = entries[0].index;
    const yAt = (value) => bottom - ratio(value) * innerH;
    // Both stores omit zero-count days. Leave dates before the first record unplotted.
    const dots = Array.from({ length: end - firstDay + 1 }, (_, offset) => {
      const index = firstDay + offset;
      const peak = values.get(index) ?? 0;
      return { x: xAt(index), y: yAt(peak), day: dayKey(index), peak };
    });
    const ticks = tickValues.map((value) => ({ value, y: yAt(value) }));
    const points = dots.map(({ x, y }) => `${round(x)},${round(y)}`).join(" ");
    const area = [
      `M ${round(dots[0].x)} ${bottom}`,
      ...dots.map(({ x, y }) => `L ${round(x)} ${round(y)}`),
      `L ${round(dots.at(-1).x)} ${bottom}`,
      "Z",
    ].join(" ");
    return { points, area, dots, max, ticks };
  }

  return {
    ...buildSeries(peaks, peakMax, peakScale),
    visitors: buildSeries(newVisitors, visitorMax, visitorScale),
    labels,
    plot: { left, right: left + innerW, top: pad, bottom },
  };
}

export function createSecretTapGesture({
  tapsRequired = 5,
  gapMs = 650,
  now = () => Date.now(),
} = {}) {
  let taps = 0;
  let lastTapAt = 0;

  return function registerTap() {
    const at = now();
    taps = at - lastTapAt > gapMs ? 1 : taps + 1;
    lastTapAt = at;
    if (taps < tapsRequired) return false;
    taps = 0;
    return true;
  };
}

function normalizeDays(days, field) {
  if (!Array.isArray(days)) return [];
  return days
    .flatMap((entry) => {
      const count = entry?.[field];
      if (!Number.isFinite(count) || count < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(entry.day)) return [];
      const index = Date.parse(entry.day) / DAY_MS;
      if (!Number.isInteger(index) || dayKey(index) !== entry.day) return [];
      return [{ index, count: Math.floor(count) }];
    })
    .sort((left, right) => left.index - right.index);
}

function countScale(record) {
  const target = Math.max(1, record / 2);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 2.5, 5, 10].map((value) => value * magnitude)
    .find((value) => value >= target && Number.isInteger(value));
  const ceiling = Math.ceil(record / step) * step;
  return {
    ceiling,
    values: Array.from({ length: ceiling / step + 1 }, (_, index) => index * step),
    ratio: (value) => value / ceiling,
  };
}

function visitorCountScale(record) {
  const unit = Math.max(1, 10 ** (Math.floor(Math.log10(record)) - 1));
  const ceiling = Math.ceil(record / unit) * unit;
  // The offset keeps zero on the axis and gives ordinary days more room than the outliers.
  const offset = 20;
  const range = Math.log1p(ceiling / offset);
  const middle = [1 / 3, 2 / 3].map((fraction) => {
    const count = offset * Math.expm1(range * fraction);
    const place = Math.max(1, 10 ** Math.floor(Math.log10(count)));
    return Math.round(count / place) * place;
  });
  return {
    ceiling,
    values: [...new Set([0, ...middle, ceiling])],
    ratio: (value) => Math.log1p(value / offset) / range,
  };
}

function dayKey(index) {
  return new Date(index * DAY_MS).toISOString().slice(0, 10);
}

function createSeriesLayer(series, metric, background) {
  if (!series.dots.length) return null;
  const group = createSvgChild("g", {
    class: "dawgs-peaks__series",
    "data-series": metric,
  });
  group.classList.toggle("dawgs-peaks__series--background", background);
  group.append(
    createSvgChild("path", { class: "dawgs-peaks__area", d: series.area }),
    createSvgChild("polyline", { class: "dawgs-peaks__line", points: series.points, fill: "none" }),
  );
  return group;
}

function formatDayLabel(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  return `${Number(match[2])}/${Number(match[3])}`;
}

function createSvgChild(name, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, value);
  }
  return node;
}

function createSvgLabel(text, x, y, anchor = "middle") {
  const label = createSvgChild("text", { class: "dawgs-peaks__label", x, y, "text-anchor": anchor });
  label.textContent = text;
  return label;
}

function round(value) {
  return Math.round(value * 10) / 10;
}
