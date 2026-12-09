import { SOURCE_STATUSES } from "./player/sourceStatus.js";
import { formatEpisodeDuration, formatEpisodeLabel, formatTimeRemaining } from "./utils.js";
import { formatViewSignal, VIEW_EYE_ICON, VIEW_PENDING_MARK } from "./community/communitySignals.js?v=poll-cut-a";

export const DURATION_ICON = `
  <svg aria-hidden="true" viewBox="0 0 64 64" fill="currentColor">
    <path d="M32,0C14.328,0,0,14.328,0,32s14.328,32,32,32s32-14.328,32-32S49.672,0,32,0z M42.844,42.844c-1.566,1.566-4.168,1.488-5.734-0.078l-7.934-7.934c-0.371-0.367-0.664-0.812-0.867-1.305C28.105,33.039,28,32.523,28,32V16c0-2.211,1.789-4,4-4s4,1.789,4,4v14.344l6.859,6.859C44.426,38.77,44.406,41.281,42.844,42.844z"></path>
  </svg>
`;

export const COMPLETED_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 6 9 17l-5-5"></path>
  </svg>
`;

export const MENU_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="5" cy="12" r="1.6"></circle>
    <circle cx="12" cy="12" r="1.6"></circle>
    <circle cx="19" cy="12" r="1.6"></circle>
  </svg>
`;

export const FAVORITE_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="m12 3.5 2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9-4.29-4.18 5.93-.86L12 3.5Z"></path>
  </svg>
`;

export const LOCK_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path fill-rule="evenodd" clip-rule="evenodd" d="M7 9V7a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h1Zm2 0h6V7a3 3 0 0 0-6 0v2Zm3 4a2 2 0 0 1 1.18 3.62L14 20h-4l.82-3.38A2 2 0 0 1 12 13Z"></path>
  </svg>
`;

export const PLAY_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="m7 4 12 8-12 8V4Z"></path>
  </svg>
`;

export const PAUSE_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="M7 5h3v14H7V5Z"></path>
    <path d="M14 5h3v14h-3V5Z"></path>
  </svg>
`;

const MARK_LISTENED_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path fill-rule="evenodd" clip-rule="evenodd" d="M12 19.5C16.1421 19.5 19.5 16.1421 19.5 12C19.5 7.85786 16.1421 4.5 12 4.5C7.85786 4.5 4.5 7.85786 4.5 12C4.5 16.1421 7.85786 19.5 12 19.5ZM12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z" fill="currentColor"/>
  </svg>
`;

const UNMARK_LISTENED_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path fill-rule="evenodd" clip-rule="evenodd" d="M12 19.5C16.1421 19.5 19.5 16.1421 19.5 12C19.5 7.85786 16.1421 4.5 12 4.5C7.85786 4.5 4.5 7.85786 4.5 12C4.5 16.1421 7.85786 19.5 12 19.5ZM12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z" fill="currentColor"/>
    <circle cx="12" cy="12" r="5.25" fill="currentColor"/>
  </svg>
`;

export const SHARE_ICON = `
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="8 6 12 2 16 6"></polyline>
    <line x1="12" y1="2" x2="12" y2="15"></line>
    <path d="M16 10h2a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h2"></path>
  </svg>
`;

export const EPISODE_SHARE_PARAM = "episode";
export const EPISODE_SHARE_SHORT_PARAM = "e";
export const EPISODE_SHARE_TIME_PARAM = "t";

const COLL_TO_CODE = Object.freeze({ MSSPOT: "ot", MSSP: "nt" });
const CODE_TO_COLL = Object.freeze({ ot: "MSSPOT", nt: "MSSP" });
const NUMBERED_SHORT_RE = /^(ot|nt)-(\d+(?:\.\d+)?)(?:-(p))?$/i;
const EX_SHORT_BODY_RE = /^(ot|nt)-ex-(\d{8})(?:-([b-z]))?$/i;

const shortCodeByKey = new Map();
const episodeByShortCode = new Map();
let shareTimeResolver = null;

export function formatShareTimestamp(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = String(minutes).padStart(hours ? 2 : 1, "0");
  const ss = String(secs).padStart(2, "0");
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

function normalizeShareTime(t) {
  const seconds = Number(t);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return Math.floor(seconds);
}

function isPaytchEpisode(episode) {
  return episode?.paytch === "PAYTCH" || episode?.collectionKind === "paytch";
}

function collectionCodeForEpisode(episode) {
  return COLL_TO_CODE[episode?.type] || "";
}

function buildNumberedShortCode(episode) {
  const coll = collectionCodeForEpisode(episode);
  const number = String(episode?.episode ?? "");
  if (!coll || !/^\d+(?:\.\d+)?$/.test(number)) return null;
  return isPaytchEpisode(episode) ? `${coll}-${number}-p` : `${coll}-${number}`;
}

function buildExShortCode(episode, dayRank = 0) {
  const coll = collectionCodeForEpisode(episode);
  const date = String(episode?.date || "").replace(/-/g, "");
  if (!coll || !/^\d{8}$/.test(date)) return null;
  const parts = [coll, "ex", date];
  if (dayRank > 0) {
    parts.push(String.fromCharCode(98 + dayRank - 1)); // b, c, ...
  }
  if (isPaytchEpisode(episode)) parts.push("p");
  return parts.join("-");
}

/** Index archive episodes for short share codes (`?e=`). Call after anthology load. */
export function setEpisodeShareCatalog(episodes) {
  shortCodeByKey.clear();
  episodeByShortCode.clear();
  const list = Array.isArray(episodes) ? episodes : [];
  const exGroups = new Map();

  for (const episode of list) {
    if (!episode?.episodeKey) continue;
    if (String(episode.episode || "").toUpperCase() === "EX") {
      const groupKey = `${episode.type}|${episode.date}|${isPaytchEpisode(episode) ? 1 : 0}`;
      const group = exGroups.get(groupKey);
      if (group) group.push(episode);
      else exGroups.set(groupKey, [episode]);
      continue;
    }
    const code = buildNumberedShortCode(episode);
    if (!code) continue;
    shortCodeByKey.set(episode.episodeKey, code);
    if (!episodeByShortCode.has(code)) episodeByShortCode.set(code, episode);
  }

  for (const group of exGroups.values()) {
    group.sort((a, b) => {
      const ai = Number(a.globalIndex) || 0;
      const bi = Number(b.globalIndex) || 0;
      if (ai !== bi) return ai - bi;
      return String(a.episodeKey).localeCompare(String(b.episodeKey));
    });
    group.forEach((episode, index) => {
      const code = buildExShortCode(episode, index);
      if (!code) return;
      shortCodeByKey.set(episode.episodeKey, code);
      if (!episodeByShortCode.has(code)) episodeByShortCode.set(code, episode);
    });
  }
}

export function buildEpisodeShortCode(episode) {
  if (!episode?.episodeKey) return null;
  return shortCodeByKey.get(episode.episodeKey) || buildNumberedShortCode(episode) || (
    String(episode.episode || "").toUpperCase() === "EX" ? buildExShortCode(episode, 0) : null
  );
}

export function resolveEpisodeByShortCode(code, catalog = null) {
  const normalized = String(code || "").trim().toLowerCase();
  if (!normalized) return null;

  const indexed = episodeByShortCode.get(normalized);
  if (indexed) return indexed;

  const list = Array.isArray(catalog) ? catalog : null;
  if (!list?.length) return null;

  const numbered = NUMBERED_SHORT_RE.exec(normalized);
  if (numbered) {
    const type = CODE_TO_COLL[numbered[1].toLowerCase()];
    const episodeNumber = numbered[2];
    const paytch = numbered[3]?.toLowerCase() === "p";
    return list.find((episode) => (
      episode.type === type
      && String(episode.episode) === episodeNumber
      && isPaytchEpisode(episode) === paytch
    )) || null;
  }

  // Strip trailing -p first so it never collides with day-letter -b/-c.
  let exBody = normalized;
  let exPaytch = false;
  if (exBody.endsWith("-p")) {
    exPaytch = true;
    exBody = exBody.slice(0, -2);
  }
  const ex = EX_SHORT_BODY_RE.exec(exBody);
  if (ex) {
    const type = CODE_TO_COLL[ex[1].toLowerCase()];
    const yyyymmdd = ex[2];
    const date = `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
    const dayLetter = (ex[3] || "").toLowerCase();
    const dayRank = dayLetter ? dayLetter.charCodeAt(0) - 97 : 0; // b → 1
    const peers = list
      .filter((episode) => (
        episode.type === type
        && episode.date === date
        && String(episode.episode || "").toUpperCase() === "EX"
        && isPaytchEpisode(episode) === exPaytch
      ))
      .sort((a, b) => {
        const ai = Number(a.globalIndex) || 0;
        const bi = Number(b.globalIndex) || 0;
        if (ai !== bi) return ai - bi;
        return String(a.episodeKey).localeCompare(String(b.episodeKey));
      });
    return peers[dayRank] || null;
  }

  return null;
}

/** Optional `(episode) => seconds` used when share is invoked without an explicit `t`. */
export function setEpisodeShareTimeResolver(resolver) {
  shareTimeResolver = typeof resolver === "function" ? resolver : null;
}

function buildShareText(episode, { t } = {}) {
  const label = formatEpisodeLabel(episode);
  const title = episode.title || "Untitled episode";
  const base = `${label} — ${title}`;
  const seconds = normalizeShareTime(t);
  if (seconds == null) return base;
  return `${base} @ ${formatShareTimestamp(seconds)}`;
}

export function buildEpisodeShareUrl(episode, { t } = {}) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  const shortCode = buildEpisodeShortCode(episode);
  if (shortCode) {
    url.searchParams.set(EPISODE_SHARE_SHORT_PARAM, shortCode);
  } else if (episode?.episodeKey) {
    // Permanent long-form failsafe if short-code can't be built.
    url.searchParams.set(EPISODE_SHARE_PARAM, episode.episodeKey);
  }
  const seconds = normalizeShareTime(t);
  if (seconds != null) {
    url.searchParams.set(EPISODE_SHARE_TIME_PARAM, String(seconds));
  }
  return url.toString();
}

export function getEpisodeRowHTML({ includePlay = true, includeSignals = false, includeDuration = false } = {}) {
  const playIcon = includePlay
    ? `<span class="episode-row__play-icon" aria-hidden="true"></span>`
    : "";
  const duration = includeDuration
    ? `<span class="episode-row__signal episode-row__duration">
        <span class="episode-row__signal-icon" aria-hidden="true">${DURATION_ICON}</span>
        <span class="episode-row__duration-value"></span>
      </span>`
    : "";
  const views = includeSignals
    ? `<span class="episode-row__signal episode-row__signal--views" data-signal="views" aria-label="Episode views">
        <span class="episode-row__signal-icon" aria-hidden="true">${VIEW_EYE_ICON}</span>
        <span class="episode-row__signal-count" data-views-count>${VIEW_PENDING_MARK}</span>
      </span>`
    : "";
  const signals = duration || views ? `<span class="episode-row__signals">${duration}${views}</span>` : "";

  return `
    <button class="episode-row__cover${includePlay ? " episode-row__play" : ""}" type="button">
      <img src="" alt="">
      ${playIcon}
    </button>
    <div class="episode-row__body">
      <button class="episode-row__select" type="button">
        <span class="episode-row__main">
          <span class="episode-row__line">
            <span class="episode-row__meta">
              <span class="episode-row__episode"></span>
              <span class="episode-row__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" hidden>
                <span class="episode-row__progress-fill"></span>
              </span>
              <span class="episode-row__time-left" hidden></span>
              <span class="episode-row__completed" hidden aria-label="Completed">${COMPLETED_ICON}</span>
            </span>
            <span class="episode-row__title">
              <span class="episode-row__title-text"></span>
            </span>
          </span>
          ${signals}
        </span>
      </button>
    </div>
    <div class="episode-row__aside">
      <button class="episode-row__date" type="button"></button>
      <div class="episode-row__actions">
        <button
          class="episode-row__favorite"
          type="button"
          aria-pressed="false"
          aria-label="Add to favorites"
        >${FAVORITE_ICON}</button>
        <div class="episode-row__menu">
          <button
            class="episode-row__menu-toggle"
            type="button"
            aria-expanded="false"
            aria-haspopup="menu"
            aria-label="Episode options"
          >${MENU_ICON}</button>
          <div class="episode-row__menu-panel" role="menu" hidden>
            <button class="episode-row__menu-item" type="button" role="menuitem" data-action="mark-listened" hidden>
              <span class="episode-row__menu-icon" aria-hidden="true">${MARK_LISTENED_ICON}</span>
              <span class="episode-row__menu-label">Mark as listened</span>
            </button>
            <button class="episode-row__menu-item" type="button" role="menuitem" data-action="unmark-listened" hidden>
              <span class="episode-row__menu-icon" aria-hidden="true">${UNMARK_LISTENED_ICON}</span>
              <span class="episode-row__menu-label">Unmark as listened</span>
            </button>
            <button class="episode-row__menu-item" type="button" role="menuitem" data-action="share">
              <span class="episode-row__menu-icon" aria-hidden="true">${SHARE_ICON}</span>
              <span class="episode-row__menu-label">Share episode</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function populateEpisodeRow(row, episode) {
  const title = episode.title || "Untitled episode";
  const episodeLabel = formatEpisodeLabel(episode);
  const coverImg = row.querySelector(".episode-row__cover img");
  const titleEl = row.querySelector(".episode-row__title-text");
  const durationEl = row.querySelector(".episode-row__duration-value");

  row.dataset.id = String(episode.id);
  row.dataset.episodeKey = episode.episodeKey;
  if (coverImg) {
    coverImg.src = episode.coverUrl;
    coverImg.alt = "";
  }
  row.querySelector(".episode-row__episode").textContent = episodeLabel;
  if (titleEl) titleEl.textContent = title;
  if (durationEl) durationEl.textContent = formatEpisodeDuration(episode.durationSeconds, { minutesOnly: true });
  row.querySelector(".episode-row__date").textContent = episode.date || "";
  row.querySelector(".episode-row__cover:not(.episode-row__play)")?.setAttribute("aria-label", `Select ${title}`);
  row.querySelector(".episode-row__date")?.setAttribute("aria-label", `Select ${title}`);
}

function updateEpisodeRowPlayButton(playButton, episode, getSourceStatusForEpisode, isPlaybackActive) {
  if (!playButton) return;
  const title = episode.title || "Untitled episode";
  const sourceStatus = getSourceStatusForEpisode(episode);
  const isLocked = sourceStatus.id === SOURCE_STATUSES.RSS_REQUIRED;
  const isReady = sourceStatus.id === SOURCE_STATUSES.READY;
  const mode = isLocked ? "locked" : isReady && isPlaybackActive ? "pause" : "play";
  if (playButton.dataset.controlMode !== mode) {
    playButton.querySelector(".episode-row__play-icon").innerHTML =
      mode === "locked" ? LOCK_ICON : mode === "pause" ? PAUSE_ICON : PLAY_ICON;
    playButton.dataset.controlMode = mode;
  }
  playButton.setAttribute(
    "aria-label",
    isLocked
      ? `Connect Patreon RSS for ${title}`
      : isReady
        ? `${mode === "pause" ? "Pause" : "Play"} ${title}`
        : `Open player for ${title}`,
  );
}

export function updateEpisodeRowProgress(row, episode, playbackProgressStore) {
  const progressEl = row.querySelector(".episode-row__progress");
  const timeLeftEl = row.querySelector(".episode-row__time-left");
  const completedEl = row.querySelector(".episode-row__completed");
  const fillEl = row.querySelector(".episode-row__progress-fill");
  if (!progressEl || !completedEl || !fillEl) return;

  const progress = playbackProgressStore?.getEpisodeProgress(episode.episodeKey) || { status: "none" };
  row.classList.toggle("is-finished", progress.status === "completed");

  if (progress.status === "completed") {
    progressEl.hidden = true;
    if (timeLeftEl) timeLeftEl.hidden = true;
    completedEl.hidden = false;
    return;
  }

  if (progress.status === "in-progress") {
    const percent = Math.round(progress.fraction * 100);
    const timeLeftLabel = formatTimeRemaining(progress.remainingSeconds);
    progressEl.hidden = false;
    completedEl.hidden = true;
    fillEl.style.width = `${percent}%`;
    progressEl.setAttribute("aria-valuenow", String(percent));
    progressEl.setAttribute(
      "aria-label",
      timeLeftLabel ? `${percent}% listened, ${timeLeftLabel}` : `${percent}% listened`,
    );
    if (timeLeftEl) {
      timeLeftEl.hidden = !timeLeftLabel;
      timeLeftEl.textContent = timeLeftLabel;
    }
    return;
  }

  progressEl.hidden = true;
  if (timeLeftEl) timeLeftEl.hidden = true;
  completedEl.hidden = true;
  fillEl.style.width = "0%";
  progressEl.removeAttribute("aria-valuenow");
  progressEl.removeAttribute("aria-label");
}

export function updateEpisodeRowFavorite(row, episode, favoritesStore) {
  const favoriteButton = row.querySelector(".episode-row__favorite");
  if (!favoriteButton) return;
  const isFavorite = favoritesStore?.has(episode) ?? false;
  favoriteButton.setAttribute("aria-pressed", isFavorite ? "true" : "false");
  favoriteButton.setAttribute(
    "aria-label",
    isFavorite ? "Remove from favorites" : "Add to favorites",
  );
}

export function updateEpisodeRowSignals(row, episode, communitySignals) {
  const viewsElement = row.querySelector('[data-signal="views"] [data-views-count]');
  if (!viewsElement) return;
  const signals = communitySignals?.getEpisodeSignals(episode.episodeKey) || {
    stars: null,
    views: null,
  };
  // null = still loading → SVG dash; finite (including 0) once counts have resolved
  if (!Number.isFinite(signals.views)) {
    viewsElement.innerHTML = VIEW_PENDING_MARK;
  } else {
    viewsElement.textContent = formatViewSignal(signals.views, { compact: true });
  }
}

export function updateEpisodeRowMenuItems(row, episode, playbackProgressStore) {
  const menuRoot = row.querySelector(".episode-row__menu");
  if (!menuRoot) return;
  const progress = playbackProgressStore?.getEpisodeProgress(episode.episodeKey) || { status: "none" };
  const isCompleted = progress.status === "completed";
  const panel = menuRoot.querySelector(".episode-row__menu-panel")
    || (menuRoot.classList.contains("is-open")
      ? document.body.querySelector(".episode-row__menu-panel:not([hidden])")
      : null);
  if (!panel) return;
  const markButton = panel.querySelector('[data-action="mark-listened"]');
  const unmarkButton = panel.querySelector('[data-action="unmark-listened"]');
  if (markButton) markButton.hidden = isCompleted;
  if (unmarkButton) unmarkButton.hidden = !isCompleted;
}

export function refreshEpisodeRow(row, episode, {
  playbackProgressStore,
  favoritesStore,
  communitySignals,
  getSourceStatusForEpisode,
  isSelected = false,
  isPlaybackActive = false,
  includePlay = true,
  includeSignals = false,
} = {}) {
  populateEpisodeRow(row, episode);
  if (includePlay) {
    updateEpisodeRowPlayButton(row.querySelector(".episode-row__play"), episode, getSourceStatusForEpisode, isPlaybackActive);
  }
  updateEpisodeRowProgress(row, episode, playbackProgressStore);
  updateEpisodeRowFavorite(row, episode, favoritesStore);
  if (includeSignals) updateEpisodeRowSignals(row, episode, communitySignals);
  updateEpisodeRowMenuItems(row, episode, playbackProgressStore);
  row.classList.toggle("is-selected", isSelected);
  updateEpisodeRowMarquee(row, isSelected);
}

export function updateEpisodeRowMarquee(row, isSelected) {
  const title = row.querySelector(".episode-row__title");
  const titleText = row.querySelector(".episode-row__title-text");
  if (!title || !titleText) return;

  const shouldMarquee = isSelected || row.dataset.marquee === "always";

  if (!shouldMarquee) {
    stopEpisodeRowMarquee(title, titleText);
    return;
  }

  requestAnimationFrame(() => {
    if (row.dataset.marquee !== "always" && !row.classList.contains("is-selected")) return;
    const distance = titleText.scrollWidth - title.clientWidth;
    const marqueeKey = `${title.clientWidth}:${titleText.scrollWidth}`;
    if (distance <= 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stopEpisodeRowMarquee(title, titleText);
      return;
    }
    if (title.dataset.marqueeKey === marqueeKey && titleText.getAnimations().length) return;

    stopEpisodeRowMarquee(title, titleText);
    title.dataset.marqueeKey = marqueeKey;
    const holdMs = 1000;
    const fadeMs = 280;
    const resetMs = 120;
    const speedPxPerSecond = 42;
    const scrollMs = Math.max(4200, Math.min(18000, (distance / speedPxPerSecond) * 1000));
    const duration = holdMs + scrollMs + holdMs + fadeMs + resetMs + fadeMs;
    titleText.animate(
      [
        { transform: "translateX(0)", opacity: 1, offset: 0 },
        { transform: "translateX(0)", opacity: 1, offset: holdMs / duration },
        { transform: `translateX(${-distance}px)`, opacity: 1, offset: (holdMs + scrollMs) / duration },
        { transform: `translateX(${-distance}px)`, opacity: 1, offset: (holdMs + scrollMs + holdMs) / duration },
        { transform: `translateX(${-distance}px)`, opacity: 0, offset: (holdMs + scrollMs + holdMs + fadeMs) / duration },
        { transform: "translateX(0)", opacity: 0, offset: (holdMs + scrollMs + holdMs + fadeMs + resetMs) / duration },
        { transform: "translateX(0)", opacity: 1, offset: 1 },
      ],
      { duration, easing: "linear", iterations: Infinity },
    );
  });
}

export function stopEpisodeRowMarquee(title, titleText) {
  titleText.getAnimations().forEach((animation) => animation.cancel());
  titleText.style.transform = "";
  titleText.style.opacity = "";
  delete title.dataset.marqueeKey;
}

export function createEpisodeRowMenuManager({ scrollRoot, animatePopup = false } = {}) {
  let openMenu = null;
  let menuIgnoreOutsideUntil = 0;
  const closingPanels = new WeakMap();

  function positionMenuPanel(panel, toggleButton) {
    const rect = toggleButton.getBoundingClientRect();
    const panelWidth = 228;
    const margin = 8;
    let top = rect.bottom + 6;
    let left = rect.right - panelWidth;
    left = Math.max(margin, Math.min(left, window.innerWidth - panelWidth - margin));

    panel.style.position = "fixed";
    panel.style.width = `${panelWidth}px`;
    panel.style.left = `${left}px`;
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    panel.style.top = `${top}px`;
    panel.dataset.placement = "bottom";

    const panelHeight = panel.offsetHeight;
    if (top + panelHeight > window.innerHeight - margin) {
      top = rect.top - panelHeight - 6;
      panel.style.top = `${Math.max(margin, top)}px`;
      panel.dataset.placement = "top";
    }
  }

  function resetMenuPanelPosition(panel) {
    panel.style.position = "";
    panel.style.top = "";
    panel.style.left = "";
    panel.style.right = "";
    panel.style.width = "";
    panel.style.bottom = "";
    delete panel.dataset.placement;
  }

  function closeEpisodeMenu() {
    if (!openMenu) return;
    const { root, panel, listeners } = openMenu;
    const toggleButton = root.querySelector(".episode-row__menu-toggle");
    toggleButton?.setAttribute("aria-expanded", "false");
    panel.inert = true;
    panel.setAttribute("hidden", "");
    root.classList.remove("is-open");
    document.removeEventListener("pointerdown", listeners.outside, true);
    document.removeEventListener("click", listeners.outside, true);
    document.removeEventListener("keydown", listeners.escape);
    scrollRoot?.removeEventListener("scroll", listeners.scroll);
    window.removeEventListener("resize", listeners.scroll);
    panel.removeEventListener("wheel", listeners.scroll);
    panel.removeEventListener("touchmove", listeners.scroll);
    openMenu = null;
    menuIgnoreOutsideUntil = 0;

    const finishClose = () => {
      closingPanels.delete(panel);
      root.append(panel);
      resetMenuPanelPosition(panel);
    };
    const fade = animatePopup && panel.getAnimations().find((animation) => animation.transitionProperty === "opacity");
    if (!fade) {
      finishClose();
      return;
    }

    closingPanels.set(panel, finishClose);
    const finishFade = () => {
      if (closingPanels.get(panel) === finishClose) finishClose();
    };
    void fade.finished.then(finishFade, finishFade);
  }

  function openEpisodeMenu(menuRoot, episode, toggleButton, panel, row, onRefresh) {
    closeEpisodeMenu();
    closingPanels.get(panel)?.();
    onRefresh?.(row, episode);
    toggleButton.setAttribute("aria-expanded", "true");
    menuRoot.classList.add("is-open");
    panel.classList.toggle("is-animated", animatePopup);
    document.body.append(panel);
    panel.inert = false;
    panel.removeAttribute("hidden");
    positionMenuPanel(panel, toggleButton);
    menuIgnoreOutsideUntil = Date.now() + 320;

    const listeners = {
      outside: (event) => {
        if (Date.now() < menuIgnoreOutsideUntil) return;
        if (menuRoot.contains(event.target) || panel.contains(event.target)) return;
        closeEpisodeMenu();
      },
      escape: (event) => {
        if (event.key === "Escape") closeEpisodeMenu();
      },
      scroll: () => closeEpisodeMenu(),
    };

    const menu = { root: menuRoot, panel, listeners };
    openMenu = menu;
    scrollRoot?.addEventListener("scroll", listeners.scroll, { passive: true });
    window.addEventListener("resize", listeners.scroll, { passive: true });
    if (animatePopup) {
      // The portaled panel sits outside the list, so gestures here don't reach its scroller.
      panel.addEventListener("wheel", listeners.scroll, { passive: true });
      panel.addEventListener("touchmove", listeners.scroll, { passive: true });
    }
    window.setTimeout(() => {
      if (openMenu !== menu) return;
      positionMenuPanel(panel, toggleButton);
      document.addEventListener("pointerdown", listeners.outside, true);
      document.addEventListener("click", listeners.outside, true);
      document.addEventListener("keydown", listeners.escape);
    }, 0);
  }

  function isMenuOpen(menuRoot) {
    return openMenu?.root === menuRoot;
  }

  function getOpenMenuRoot() {
    return openMenu?.root ?? null;
  }

  return { closeEpisodeMenu, openEpisodeMenu, isMenuOpen, getOpenMenuRoot };
}

export async function shareEpisode(episode, { t } = {}) {
  let seconds = normalizeShareTime(t);
  if (seconds == null && shareTimeResolver) {
    try {
      seconds = normalizeShareTime(shareTimeResolver(episode));
    } catch {
      seconds = null;
    }
  }
  const text = buildShareText(episode, { t: seconds });
  const url = buildEpisodeShareUrl(episode, { t: seconds });
  const shareData = {
    title: text,
    text,
    url,
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
    } catch (error) {
      console.warn("[MSSP] Could not copy episode share text.", error);
    }
  }
}

export function bindEpisodeRow(row, episode, {
  includePlay = true,
  marqueeAlways = false,
  playbackProgressStore,
  favoritesStore,
  onFavoriteToggle,
  menuManager,
  onSelect,
  onActivate,
  onPlaybackToggle,
  onMarkListened,
  onProgressChange,
} = {}) {
  const coverButton = row.querySelector(".episode-row__cover");
  const selectButton = row.querySelector(".episode-row__select");
  const dateButton = row.querySelector(".episode-row__date");
  const favoriteButton = row.querySelector(".episode-row__favorite");
  const menuRoot = row.querySelector(".episode-row__menu");
  const toggleButton = row.querySelector(".episode-row__menu-toggle");
  const panel = row.querySelector(".episode-row__menu-panel");

  const activate = (event) => {
    menuManager?.closeEpisodeMenu();
    if (onActivate) {
      onActivate(episode, event);
      return;
    }
    onSelect?.(episode, event);
  };

  const togglePlayback = (event) => {
    menuManager?.closeEpisodeMenu();
    onPlaybackToggle?.(episode, event.currentTarget);
  };

  coverButton?.addEventListener("click", includePlay ? togglePlayback : activate);
  selectButton?.addEventListener("click", activate);
  dateButton?.addEventListener("click", (event) => {
    event.stopPropagation();
    activate(event);
  });

  favoriteButton?.addEventListener("click", (event) => {
    event.stopPropagation();
    menuManager?.closeEpisodeMenu();
    if (onFavoriteToggle) onFavoriteToggle(episode);
    else favoritesStore?.toggle(episode);
    updateEpisodeRowFavorite(row, episode, favoritesStore);
  });

  toggleButton?.addEventListener("click", (event) => {
    event.stopPropagation();
    if (menuManager?.isMenuOpen(menuRoot)) {
      menuManager.closeEpisodeMenu();
      return;
    }
    menuManager?.openEpisodeMenu(menuRoot, episode, toggleButton, panel, row, (targetRow, targetEpisode) => {
      updateEpisodeRowMenuItems(targetRow, targetEpisode, playbackProgressStore);
    });
  });

  panel?.addEventListener("click", (event) => event.stopPropagation());

  panel?.querySelector('[data-action="mark-listened"]')?.addEventListener("click", (event) => {
    event.stopPropagation();
    if (onMarkListened) {
      onMarkListened(episode, row);
      return;
    }
    playbackProgressStore?.markCompleted(episode.episodeKey);
    updateEpisodeRowProgress(row, episode, playbackProgressStore);
    updateEpisodeRowMenuItems(row, episode, playbackProgressStore);
    menuManager?.closeEpisodeMenu();
    onProgressChange?.();
  });

  panel?.querySelector('[data-action="unmark-listened"]')?.addEventListener("click", (event) => {
    event.stopPropagation();
    playbackProgressStore?.removePosition(episode.episodeKey);
    updateEpisodeRowProgress(row, episode, playbackProgressStore);
    updateEpisodeRowMenuItems(row, episode, playbackProgressStore);
    menuManager?.closeEpisodeMenu();
    onProgressChange?.();
  });

  panel?.querySelector('[data-action="share"]')?.addEventListener("click", async (event) => {
    event.stopPropagation();
    menuManager?.closeEpisodeMenu();
    await shareEpisode(episode);
  });

  if (!includePlay) {
    row.classList.add("episode-row--no-play");
  }
  if (marqueeAlways) {
    row.dataset.marquee = "always";
  }
}

export function createEpisodeRow(episode, options = {}) {
  const row = document.createElement("div");
  row.className = "episode-row";
  row.innerHTML = getEpisodeRowHTML(options);
  bindEpisodeRow(row, episode, options);
  refreshEpisodeRow(row, episode, options);
  return row;
}
