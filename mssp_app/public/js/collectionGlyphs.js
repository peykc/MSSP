const COLLECTION_GLYPH_MARKUP = {
  old: `<text x="18" y="14.8" text-anchor="middle" fill="currentColor" font-family="Iowan Old Style, Palatino Linotype, Palatino, Georgia, Times New Roman, serif" font-size="14" font-weight="800" letter-spacing="-0.8">OT</text>`,
  // Official Patreon mark path (1080 canvas), scaled into the shared 36×20 glyph box.
  paytch: `<g transform="translate(18 10) scale(0.0122) translate(-540 -540)" fill="currentColor"><path fill-rule="nonzero" d="M1033.05 324.45c-.19-137.9-107.59-250.92-233.6-291.7-156.48-50.64-362.86-43.3-512.28 27.2-181.1 85.46-237.99 272.66-240.11 459.36-1.74 153.5 13.58 557.79 241.62 560.67 169.44 2.15 194.67-216.18 273.07-321.33 55.78-74.81 127.6-95.94 216.01-117.82 151.95-37.61 255.51-157.53 255.29-316.38z"/></g>`,
  new: `<text x="18" y="14.8" text-anchor="middle" fill="currentColor" font-family="Iowan Old Style, Palatino Linotype, Palatino, Georgia, Times New Roman, serif" font-size="14" font-weight="800" letter-spacing="-0.8">NT</text>`,
  cancelled: `<image href="./assets/icons/hand-from-ground.svg" x="6" y="0" width="24" height="20" preserveAspectRatio="xMidYMid meet"></image>`,
};

export function renderCollectionGlyphSvg(kind, className = "", viewBox = "0 0 36 20") {
  const markup = COLLECTION_GLYPH_MARKUP[kind] || COLLECTION_GLYPH_MARKUP.old;
  const classAttr = className ? ` class="${className}"` : "";
  return `<svg${classAttr} data-kind="${kind}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${markup}</svg>`;
}

export function renderCollectionCardGlyph(kind) {
  return `<span class="collection-card__glyph-frame">${renderCollectionGlyphSvg(kind, "collection-card__glyph")}</span>`;
}

export function renderCalCellGlyph(kind, positionClass, accent) {
  return `<span class="cal-cell__glyph ${positionClass}" style="--glyph-color: ${accent}">${renderCollectionGlyphSvg(kind, "cal-cell__glyph__svg")}</span>`;
}
