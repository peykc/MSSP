import {
  createEpisodeRow,
  createEpisodeRowMenuManager,
  refreshEpisodeRow,
  updateEpisodeRowSignals,
} from "./episodeRow.js?v=share-short-a";

const OVERSCAN = 8;

function getRowHeight() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--row").trim();
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 64;
}

export function createEpisodeList({
  dom,
  state,
  playerState,
  getVisibleEpisodes,
  renderDetails,
  dismissGlobalTooltip,
  onPlaybackToggle,
  getSourceStatusForEpisode,
  playbackProgressStore,
  favoritesStore,
  communitySignals,
  onFavoriteToggle,
}) {
  const rowCache = new Map();
  const menuManager = createEpisodeRowMenuManager({ scrollRoot: dom.episodeList, animatePopup: true });
  const rowViewOptions = {
    includePlay: true,
    includeSignals: true,
    playbackProgressStore,
    favoritesStore,
    communitySignals,
    getSourceStatusForEpisode,
  };
  let activePlaybackKey = null;
  let renderedWindow = null;

  function closeEpisodeMenu() {
    menuManager.closeEpisodeMenu();
  }

  function syncEmptyState() {
    const empty = state.visibleEpisodes.length === 0;
    if (!dom.episodeListEmpty) return;
    dom.episodeListEmpty.hidden = !empty;
    dom.episodeListEmpty.textContent = state.favoritesOnly
      ? "No Favorites :("
      : "No episodes match this view.";
  }

  function clearRows() {
    closeEpisodeMenu();
    rowCache.clear();
    renderedWindow = null;
    dom.listItems.innerHTML = "";
    communitySignals?.setTrackedEpisodeKeys("archive", []);
    syncEmptyState();
  }

  function applyEpisodeFilters({ resetSelection = false, preserveScroll = false } = {}) {
    const previousScrollTop = dom.episodeList.scrollTop;
    const anchorIndex = Math.floor(previousScrollTop / getRowHeight());
    const anchorOffset = previousScrollTop - anchorIndex * getRowHeight();
    const anchorEpisode = preserveScroll ? state.visibleEpisodes[anchorIndex] : null;

    state.visibleEpisodes = getVisibleEpisodes();
    const selectedIsVisible = state.visibleEpisodes.some((episode) => episode.id === state.selectedEpisodeId);
    if (resetSelection || !selectedIsVisible) {
      state.selectedEpisodeId = state.visibleEpisodes[0]?.id ?? null;
    }
    clearRows();
    dom.listSpacer.style.height = `${state.visibleEpisodes.length * getRowHeight()}px`;

    if (!preserveScroll) return;

    const anchorNewIndex = anchorEpisode
      ? state.visibleEpisodes.findIndex((episode) => episode.id === anchorEpisode.id)
      : -1;
    const maxScrollTop = Math.max(0, state.visibleEpisodes.length * getRowHeight() - dom.episodeList.clientHeight);
    const nextScrollTop = anchorNewIndex >= 0
      ? anchorNewIndex * getRowHeight() + anchorOffset
      : Math.min(previousScrollTop, maxScrollTop);
    dom.episodeList.scrollTop = Math.max(0, Math.min(nextScrollTop, maxScrollTop));
    dismissGlobalTooltip?.();
    closeEpisodeMenu();
  }

  function renderVisibleRows() {
    syncEmptyState();
    syncVisibleRows(true);
  }

  function handleScroll() {
    syncVisibleRows(false);
  }

  function syncVisibleRows(refresh) {
    const rowHeight = getRowHeight();
    const viewportHeight = dom.episodeList.clientHeight;
    const scrollTop = dom.episodeList.scrollTop;
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
    const end = Math.min(state.visibleEpisodes.length, Math.ceil((scrollTop + viewportHeight) / rowHeight) + OVERSCAN);
    const sameRowHeight = renderedWindow?.rowHeight === rowHeight;
    if (!refresh && sameRowHeight && start === renderedWindow.start && end === renderedWindow.end) return;
    renderedWindow = { start, end, rowHeight };

    if (menuManager.getOpenMenuRoot() && !menuManager.getOpenMenuRoot().isConnected) {
      closeEpisodeMenu();
    }
    const visibleKeys = new Set();
    const visibleEpisodeKeys = [];

    for (let index = start; index < end; index += 1) {
      const episode = state.visibleEpisodes[index];
      const key = episode.id;
      visibleKeys.add(key);
      visibleEpisodeKeys.push(episode.episodeKey);
      let row = rowCache.get(key);
      const mounted = row?.parentElement === dom.listItems;
      if (mounted && !refresh && sameRowHeight) continue;

      const options = {
        ...rowViewOptions,
        isSelected: episode.id === state.selectedEpisodeId,
        isPlaybackActive: episode.episodeKey === activePlaybackKey,
      };
      if (row) refreshEpisodeRow(row, episode, options);
      else row = createArchiveRow(episode, options);
      row.style.transform = `translateY(${index * rowHeight}px)`;
      if (!mounted) dom.listItems.append(row);
    }
    communitySignals?.setTrackedEpisodeKeys("archive", visibleEpisodeKeys);

    for (const child of [...dom.listItems.children]) {
      const key = Number(child.dataset.id);
      if (!visibleKeys.has(key)) {
        if (child.querySelector(".episode-row__menu.is-open")) closeEpisodeMenu();
        child.remove();
      }
    }
  }

  function createArchiveRow(episode, options) {
    const row = createEpisodeRow(episode, {
      ...options,
      includeDuration: true,
      menuManager,
      onFavoriteToggle,
      onSelect: () => {
        closeEpisodeMenu();
        state.selectedEpisodeId = episode.id;
        renderDetails();
        renderVisibleRows();
      },
      onPlaybackToggle,
    });
    rowCache.set(episode.id, row);
    return row;
  }

  playerState.subscribe(({ selectedEpisode, playbackRequested }) => {
    const nextKey = playbackRequested ? selectedEpisode?.episodeKey ?? null : null;
    if (nextKey === activePlaybackKey) return;
    activePlaybackKey = nextKey;
    if (dom.listItems.childElementCount) renderVisibleRows();
  });

  communitySignals?.subscribe((changedKeys) => {
    for (const row of dom.listItems.children) {
      const episodeKey = row.dataset.episodeKey;
      if (changedKeys.size && !changedKeys.has(episodeKey)) continue;
      const episode = state.visibleEpisodes.find((item) => item.episodeKey === episodeKey);
      if (episode) updateEpisodeRowSignals(row, episode, communitySignals);
    }
  });

  return {
    applyEpisodeFilters,
    clearRows,
    closeEpisodeMenu,
    handleScroll,
    renderVisibleRows,
  };
}
