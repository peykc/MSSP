import { formatCount, formatDateRange } from "./utils.js";
import { renderCollectionGlyphSvg } from "./collectionGlyphs.js?v=hours-reel";
import { createPitchCounter } from "./community/pitchCounter.js?v=pitch-d";
import { heatmapColor, heatmapGradient } from "./heatmapPalette.js";

const COLLECTION_ORDER = ["old", "paytch", "new"];
const COLLECTION_GLYPH_VIEWBOXES = {
  paytch: "11.5 3.5 13 13",
};
const COLLECTION_LETTERS = { old: "OT", new: "NT" };

function renderSummaryGlyph(kind, className) {
  if (COLLECTION_LETTERS[kind]) {
    return `<span class="${className}--letters" aria-hidden="true">${COLLECTION_LETTERS[kind]}</span>`;
  }
  return renderCollectionGlyphSvg(kind, className, COLLECTION_GLYPH_VIEWBOXES[kind]);
}
const COLLECTION_ACCENTS = {
  old: "#8da1b8",
  paytch: "#f96854",
  new: "#c79457",
  cancelled: "#a98bd4",
};

function visibleCenter(element, top, bottom) {
  const bounds = element.getBoundingClientRect();
  const visibleTop = Math.max(bounds.top, top);
  const visibleBottom = Math.min(bounds.bottom, bottom);
  if (visibleTop >= visibleBottom) return null;
  return ((visibleTop + visibleBottom) / 2 - top) / (bottom - top);
}

function coverColorStrength(center, index = 0, count = 1) {
  if (center === null) return 0;
  // Give each card its own interval on both sides of the full-color range.
  const fadeIn = (0.80 - center) / 0.22 * count - index;
  const fadeOut = (center - 0.14) / 0.28 * count - (count - 1 - index);
  const strength = Math.max(0, Math.min(1, fadeIn, fadeOut));
  return strength * strength * (3 - 2 * strength);
}

function renderExploreCalendarPreview() {
  const weekdays = ["S", "M", "T", "W", "T", "F", "S"]
    .map((day) => `<span class="explore-preview__weekday">${day}</span>`)
    .join("");

  /* Sunday-start month with leading blank Sun of week 1 and trailing blank Sat
     of week 2. Highlights — OT/PAYTCH split Tue, PAYTCH Thu, OT Sat,
     cancelled Mon (like 2019-09-16), NT Thu, NT/PAYTCH split Fri. */
  const cells = [
    { blank: true },
    {},
    { kinds: ["old", "paytch"] },
    {},
    { kind: "paytch" },
    {},
    { kind: "old" },
    {},
    { kind: "cancelled" },
    {},
    {},
    { kind: "new" },
    { kinds: ["new", "paytch"] },
    { blank: true },
  ].map((cell) => {
    if (cell.blank) {
      return '<span class="explore-preview__cell explore-preview__cell--blank"></span>';
    }
    const kinds = cell.kinds || (cell.kind ? [cell.kind] : null);
    if (!kinds) {
      return '<span class="explore-preview__cell"></span>';
    }
    if (kinds.length >= 2) {
      const topLeftKind = kinds.find((kind) => kind !== "paytch") || kinds[0];
      const bottomRightKind = kinds.includes("paytch")
        ? "paytch"
        : kinds.find((kind) => kind !== topLeftKind) || kinds[1];
      const topLeftAccent = COLLECTION_ACCENTS[topLeftKind];
      const bottomRightAccent = COLLECTION_ACCENTS[bottomRightKind];
      return `
        <span class="explore-preview__cell explore-preview__cell--release explore-preview__cell--split" style="--accent-a: ${topLeftAccent}; --accent-b: ${bottomRightAccent}">
          <span class="explore-preview__glyph explore-preview__glyph--tl" style="--glyph-color: ${topLeftAccent}">
            ${renderCollectionGlyphSvg(topLeftKind, "explore-preview__glyph-svg")}
          </span>
          <span class="explore-preview__glyph explore-preview__glyph--br" style="--glyph-color: ${bottomRightAccent}">
            ${renderCollectionGlyphSvg(bottomRightKind, "explore-preview__glyph-svg")}
          </span>
        </span>
      `;
    }
    const kind = kinds[0];
    const accent = COLLECTION_ACCENTS[kind];
    const releaseClass = kind === "cancelled"
      ? "explore-preview__cell--release explore-preview__cell--cancelled"
      : "explore-preview__cell--release";
    return `
      <span class="explore-preview__cell ${releaseClass}" style="--cell-accent: ${accent}">
        <span class="explore-preview__glyph" style="--glyph-color: ${accent}">
          ${renderCollectionGlyphSvg(kind, "explore-preview__glyph-svg")}
        </span>
      </span>
    `;
  }).join("");

  const legend = COLLECTION_ORDER.map((kind) => `
    <span style="color: ${COLLECTION_ACCENTS[kind]}">${renderCollectionGlyphSvg(kind, "explore-preview__legend-glyph")}</span>
  `).join("");

  return `
    <span class="explore-preview explore-preview--calendar">
      <span class="explore-preview__weekdays">${weekdays}</span>
      <span class="explore-preview__grid">${cells}</span>
      <span class="explore-preview__legend">${legend}</span>
    </span>
  `;
}

function renderExploreHeatmapPreview() {
  const pattern = [
    0.08, 0.18, 0.32, 0.55, 0.72, 0.42, 0.22,
    0.15, 0.48, 0.78, 0.95, 0.68, 0.38, 0.12,
    0.22, 0.35, 0.58, 0.82, 0.9, 0.62, 0.28,
  ];
  const cells = pattern.map((intensity) =>
    `<span class="explore-preview__heat" style="--day-color: ${heatmapColor(intensity)}"></span>`,
  ).join("");

  return `
    <span class="explore-preview explore-preview--heatmap">
      <span class="explore-preview__heat-grid">${cells}</span>
      <span class="explore-preview__scale" style="background: ${heatmapGradient()}"></span>
    </span>
  `;
}

export function createCollectionsView({
  dom,
  state,
  favoritesStore,
  calendarModal,
  fullCalendarModal,
  onOpenCollection,
  onOpenFavorites,
}) {
  let hoursMarkup = "";
  let hoursCounters = [];
  let hasAnimatedHours = false;
  let ensureHeroColorCover;
  let coverColorFrame = null;
  const touchInput = window.matchMedia("(hover: none) and (pointer: coarse)");
  const viewport = window.visualViewport;

  function scheduleCoverColorUpdate() {
    if (!touchInput.matches || coverColorFrame !== null) return;
    coverColorFrame = window.requestAnimationFrame(() => {
      coverColorFrame = null;
      if (!touchInput.matches) return;

      const appBounds = dom.app.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const top = Math.max(appBounds.top, viewportTop);
      let bottom = Math.min(appBounds.bottom, viewportTop + (viewport?.height ?? window.innerHeight));
      if (!dom.miniPlayer.hidden) {
        bottom = Math.min(bottom, dom.miniPlayer.getBoundingClientRect().top);
      }

      const heroColor = coverColorStrength(visibleCenter(dom.launchHero, top, bottom));
      const browseCenter = visibleCenter(dom.collectionGrid, top, bottom);
      dom.launchHero.style.setProperty("--cover-color", heroColor.toFixed(3));

      const cards = [...dom.collectionGrid.children];
      for (const [index, card] of cards.entries()) {
        const color = coverColorStrength(browseCenter, index, cards.length);
        card.style.setProperty("--cover-color", color.toFixed(3));
      }
    });
  }

  dom.app.addEventListener("scroll", scheduleCoverColorUpdate, { passive: true });
  window.addEventListener("resize", scheduleCoverColorUpdate);
  viewport?.addEventListener("resize", scheduleCoverColorUpdate);
  viewport?.addEventListener("scroll", scheduleCoverColorUpdate);
  touchInput.addEventListener("change", () => {
    if (touchInput.matches) ensureHeroColorCover?.();
    scheduleCoverColorUpdate();
  });
  const coverResizeObserver = new ResizeObserver(scheduleCoverColorUpdate);
  for (const element of [dom.app, dom.launchHero, dom.collectionGrid, dom.miniPlayer]) {
    coverResizeObserver.observe(element);
  }

  function mountHoursLegend({ animate = false } = {}) {
    hoursCounters.forEach((counter) => counter.destroy());
    hoursCounters = [];

    const hoursSummary = dom.launchMetrics.querySelector("#hoursSummary");
    hoursSummary?.querySelectorAll("[data-hours-count]").forEach((root) => {
      const counter = createPitchCounter(root);
      if (animate) counter.setValue(0, { animate: false });
      counter.setValue(Number(root.dataset.hoursCount), { animate });
      hoursCounters.push(counter);
    });
    hoursSummary?.querySelectorAll(".explore-total__legend > button").forEach((button) => {
      button.addEventListener("click", () => {
        const revealed = button.classList.toggle("is-revealed");
        button.setAttribute("aria-pressed", String(revealed));
      });
    });
  }

  function renderCollections() {
    dom.launchHero.innerHTML = "";
    dom.exploreGrid.innerHTML = "";
    dom.collectionGrid.innerHTML = "";

    renderHero();
    renderExplore();

    for (const id of COLLECTION_ORDER) {
      const collection = state.collections.find((item) => item.id === id);
      if (!collection) continue;

      const button = document.createElement("button");
      button.className = "collection-card";
      button.type = "button";
      button.style.setProperty("--accent", collection.accent);
      const startYear = collection.startDate?.slice(0, 4);
      const endYear = collection.endDate?.slice(0, 4);
      const yearRange = startYear && endYear
        ? (startYear === endYear ? startYear : `${startYear}–${endYear}`)
        : "";
      button.innerHTML = `
        <span class="collection-card__art">
          <img class="collection-card__cover" src="${collection.coverUrl}" alt="" decoding="async" loading="lazy" width="768" height="768">
        </span>
        <span class="collection-card__info">
          <span class="collection-card__heading">
            <span class="collection-card__title">${collection.name}</span>
            <span class="collection-card__glyph-frame" aria-hidden="true">
              ${renderSummaryGlyph(id, "collection-card__glyph")}
            </span>
          </span>
          <span class="collection-card__count">${formatCount(collection.count)}</span>
          ${yearRange ? `<span class="collection-card__years">${yearRange}</span>` : ""}
        </span>
      `;
      button.addEventListener("click", () => onOpenCollection(collection.id));
      dom.collectionGrid.append(button);
    }
    scheduleCoverColorUpdate();
  }

  function renderHero() {
    ensureHeroColorCover = null;
    dom.launchHero.innerHTML = "";
    dom.launchMetrics.replaceChildren();
    const anthology = state.collections.find((item) => item.id === "anthology");
    if (!anthology) return;

    const oldCollection = state.collections.find((item) => item.id === "old");
    const newCollection = state.collections.find((item) => item.id === "new");
    const paytchCollection = state.collections.find((item) => item.id === "paytch");
    const startYear = Number(anthology.startDate?.slice(0, 4));
    const endYear = Number(anthology.endDate?.slice(0, 4));
    const publicCount = (oldCollection?.count || 0) + (newCollection?.count || 0);
    const paytchCount = paytchCollection?.count || 0;
    const episodeCount = anthology.count || publicCount + paytchCount;
    const publicShare = episodeCount ? (publicCount / episodeCount) * 100 : 50;
    const paytchShare = episodeCount ? (paytchCount / episodeCount) * 100 : 50;
    const dateRange = startYear && endYear ? `${startYear}-${endYear}` : formatDateRange(anthology);

    const hero = document.createElement("div");
    hero.className = "collection-hero-stack";
    hero.style.setProperty("--accent", anthology.accent);
    hero.style.setProperty("--public-share", `${publicShare}%`);
    hero.style.setProperty("--paytch-share", `${paytchShare}%`);
    dom.launchMetrics.style.setProperty("--public-share", `${publicShare}%`);
    dom.launchMetrics.style.setProperty("--paytch-share", `${paytchShare}%`);
    hero.innerHTML = `
      <article class="collection-hero">
        <div class="collection-hero__art">
          <img class="collection-hero__cover" src="${anthology.coverUrl}" alt="Matt and Shane's Secret Podcast" decoding="async" fetchpriority="high" width="1536" height="960">
          <span class="collection-hero__fade" aria-hidden="true"></span>
        </div>
        <div class="collection-hero__copy">
          <img class="collection-hero__cross" src="./assets/icons/hero-cross.svg" alt="">
          <h2>${anthology.name}</h2>
        </div>
        <div class="collection-hero__date">
          <div class="collection-hero__rule" aria-hidden="true">
            <span class="collection-card__seal-arm">
              <span class="collection-card__seal-line"></span>
              <span class="collection-card__seal-tip"></span>
            </span>
            <strong>${dateRange}</strong>
            <span class="collection-card__seal-arm">
              <span class="collection-card__seal-tip"></span>
              <span class="collection-card__seal-line"></span>
            </span>
          </div>
        </div>
        <button class="collection-hero__open" type="button">
          <span class="collection-hero__open-cue">
            <span class="collection-hero__open-label">Open archive</span>
          </span>
        </button>
      </article>
      <section class="collection-hero__details" aria-label="Archive episode breakdown">
        <div class="collection-hero__total">
          <strong>${episodeCount.toLocaleString()}</strong><span>episodes</span>
        </div>
        <div class="collection-hero__proportion" aria-hidden="true">
          <span class="collection-hero__proportion-public"></span>
          <span class="collection-hero__proportion-paytch"></span>
        </div>
        <div class="collection-hero__legend">
          <div class="collection-hero__legend-public"><i></i><strong>${publicCount.toLocaleString()}</strong><span>public</span></div>
          <div class="collection-hero__legend-paytch">
            ${renderCollectionGlyphSvg("paytch", "collection-hero__legend-paytch-logo", "11.5 3.5 13 13")}
            <strong>${paytchCount.toLocaleString()}</strong><span>paytch</span>
          </div>
        </div>
        <div class="collection-hero__hours" id="hoursSummary">${hoursMarkup}</div>
      </section>
    `;
    hero.querySelector(".collection-hero__open").addEventListener("click", () => onOpenCollection(anthology.id));
    if (anthology.hoverCoverUrl) {
      const art = hero.querySelector(".collection-hero__art");
      ensureHeroColorCover = () => {
        if (art.querySelector(".collection-hero__cover--hover")) return;
        const hover = document.createElement("img");
        hover.className = "collection-hero__cover collection-hero__cover--hover";
        hover.src = anthology.hoverCoverUrl;
        hover.alt = "";
        hover.decoding = "async";
        hover.width = 1536;
        hover.height = 960;
        art.insertBefore(hover, art.querySelector(".collection-hero__fade"));
      };
      if (touchInput.matches) ensureHeroColorCover();
      hero.addEventListener("pointerenter", ensureHeroColorCover, { once: true });
      hero.addEventListener("focusin", ensureHeroColorCover, { once: true });
    }
    const metrics = hero.querySelector(".collection-hero__details");
    dom.launchHero.append(hero);
    dom.launchMetrics.append(metrics);
    mountHoursLegend();
  }

  async function awaitHeroCoverDecode(timeoutMs = 400) {
    const colorCover = touchInput.matches
      ? dom.launchHero.querySelector(".collection-hero__cover--hover")
      : null;
    const img = colorCover ?? dom.launchHero.querySelector(".collection-hero__cover");
    if (!img?.src) return;
    const decodePromise = typeof img.decode === "function"
      ? img.decode().catch(() => {})
      : Promise.resolve();
    await Promise.race([
      decodePromise,
      new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);
  }

  function renderExplore() {
    const hoursReady = state.archiveEpisodes.length > 0;
    const durationByCollection = Object.fromEntries(COLLECTION_ORDER.map((id) => [id, 0]));
    let totalDurationSeconds = 0;
    if (hoursReady) {
      for (const episode of state.archiveEpisodes) {
        const duration = Number(episode.durationSeconds) || 0;
        totalDurationSeconds += duration;
        if (episode.collectionKind in durationByCollection) {
          durationByCollection[episode.collectionKind] += duration;
        }
      }
    }
    const totalHours = hoursReady
      ? Math.round(totalDurationSeconds / 3600).toLocaleString()
      : "…";
    const widthDenominator = Math.max(totalDurationSeconds, 1);
    const hourSegments = COLLECTION_ORDER.map((id) => {
      const collection = state.collections.find((item) => item.id === id);
      const seconds = durationByCollection[id];
      const value = hoursReady ? Math.round(seconds / 3600) : 0;
      return {
        id,
        name: collection?.name || id,
        accent: collection?.accent || "#f8f2ec",
        value,
        hours: hoursReady ? value.toLocaleString() : "…",
        share: hoursReady ? (seconds / widthDenominator).toFixed(6) : "1",
      };
    });
    const graphLabel = hoursReady
      ? hourSegments.map((segment) => `${segment.name}: ${segment.hours} hours`).join(", ")
      : "Loading archive hours";

    const exploreRule = `
      <span class="explore-button__rule-edge explore-button__rule-edge--start" aria-hidden="true"></span>
      <span class="collection-card__seal-tip explore-button__rule-tip explore-button__rule-tip--start" aria-hidden="true"></span>
      <span class="explore-button__rule-mid" aria-hidden="true"></span>
      <span class="collection-card__seal-tip explore-button__rule-tip explore-button__rule-tip--end" aria-hidden="true"></span>
      <span class="explore-button__rule-edge explore-button__rule-edge--end" aria-hidden="true"></span>
    `;
    const exploreDisabled = hoursReady ? "" : "disabled";
    dom.exploreGrid.innerHTML = `
      <button class="explore-button explore-button--calendar" type="button" data-explore-action="calendar" ${exploreDisabled}>
        <span class="explore-button__copy">
          <strong class="explore-button__title">Calendar</strong>
          ${exploreRule}
        </span>
        <span class="explore-button__stage" aria-hidden="true">${renderExploreCalendarPreview()}</span>
      </button>
      <button class="explore-button explore-button--heatmap" type="button" data-explore-action="heatmap" ${exploreDisabled}>
        <span class="explore-button__copy">
          <strong class="explore-button__title">Heatmap</strong>
          ${exploreRule}
        </span>
        <span class="explore-button__stage" aria-hidden="true">${renderExploreHeatmapPreview()}</span>
      </button>
    `;

    hoursMarkup = `
      <section class="explore-total" aria-label="Archive total length">
        <div class="collection-hero__total">
          <strong>${totalHours}</strong><span>total hours</span>
        </div>
        <div class="collection-hero__proportion explore-total__proportion" role="img" aria-label="${graphLabel}">
          ${hourSegments.map((segment) => `
            <span
              class="explore-total__segment"
              data-section="${segment.id}"
              style="--segment-share: ${segment.share}; --accent: ${segment.accent}"
            ></span>
          `).join("")}
        </div>
        <div class="collection-hero__legend explore-total__legend" aria-label="Hours by collection">
          ${hourSegments.map((segment) => `
            <button
              type="button"
              data-section="${segment.id}"
              style="--segment-share: ${segment.share}; --accent: ${segment.accent}"
              aria-label="${segment.name}: ${segment.hours} hours. Toggle collection symbol"
              aria-pressed="false"
              ${hoursReady ? "" : "disabled"}
            >
              <span class="explore-total__reel-window" aria-hidden="true">
                <span class="explore-total__reel">
                  <span class="explore-total__face">
                    ${hoursReady
                      ? `<span class="pitch-counter explore-total__count" data-hours-count="${segment.value}"></span>`
                      : `<span class="explore-total__loading">…</span>`}
                  </span>
                  <span class="explore-total__face">
                    ${renderSummaryGlyph(segment.id, "explore-total__glyph")}
                  </span>
                </span>
              </span>
            </button>
          `).join("")}
        </div>
      </section>
    `;
    const hoursSummary = dom.launchMetrics.querySelector("#hoursSummary");
    if (hoursSummary) hoursSummary.innerHTML = hoursMarkup;
    mountHoursLegend({ animate: hoursReady && !hasAnimatedHours });
    if (hoursReady) hasAnimatedHours = true;

    if (!hoursReady) return;

    dom.exploreGrid.querySelector('[data-explore-action="calendar"]').addEventListener("click", (event) => {
      void fullCalendarModal.open(state.archiveEpisodes, event.currentTarget);
    });
    dom.exploreGrid.querySelector('[data-explore-action="heatmap"]').addEventListener("click", (event) => {
      void calendarModal.open(state.archiveEpisodes, event.currentTarget);
    });
  }

  return {
    awaitHeroCoverDecode,
    renderCollections,
    renderExplore,
    renderHero,
  };
}
