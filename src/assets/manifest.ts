export interface SheetSpec {
  key: AssetKey;
  src: string;
  cols: number;
  rows: number;
  pad?: number;
}

export type AssetKey =
  | 'bg_title_keyart'
  | 'bg_hub_pedestal'
  | 'arena_ice'
  | 'arena_void'
  | 'arena_fire'
  | 'arena_wind'
  | 'arena_astral'
  | 'bg_town_plaza'
  | 'bg_sanctuary_pier'
  | 'heroes_portraits_sheet'
  | 'heroes_battle_tokens_sheet'
  | 'enemies_bosses_sheet'
  | 'vfx_sheet'
  | 'mythic_gear_sheet'
  | 'fish_sheet';

// Resolve game assets relative to Vite's base URL so the build works both at
// the domain root and under a sub-path (e.g. GitHub Pages /Aether-sling/).
export function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/${file}`;
}

export const ASSET_MANIFEST: Record<AssetKey, SheetSpec> = {
  bg_title_keyart: { key: 'bg_title_keyart', src: assetUrl('bg_title_keyart.png'), cols: 1, rows: 1 },
  bg_hub_pedestal: { key: 'bg_hub_pedestal', src: assetUrl('bg_hub_pedestal.png'), cols: 1, rows: 1 },
  arena_ice: { key: 'arena_ice', src: assetUrl('arena_ice.png'), cols: 1, rows: 1 },
  arena_void: { key: 'arena_void', src: assetUrl('arena_void.png'), cols: 1, rows: 1 },
  arena_fire: { key: 'arena_fire', src: assetUrl('arena_fire.png'), cols: 1, rows: 1 },
  arena_wind: { key: 'arena_wind', src: assetUrl('arena_wind.png'), cols: 1, rows: 1 },
  arena_astral: { key: 'arena_astral', src: assetUrl('arena_astral.png'), cols: 1, rows: 1 },
  bg_town_plaza: { key: 'bg_town_plaza', src: assetUrl('bg_town_plaza.png'), cols: 1, rows: 1 },
  bg_sanctuary_pier: { key: 'bg_sanctuary_pier', src: assetUrl('bg_sanctuary_pier.png'), cols: 1, rows: 1 },
  heroes_portraits_sheet: { key: 'heroes_portraits_sheet', src: assetUrl('heroes_portraits_sheet.png'), cols: 4, rows: 2, pad: 0 },
  heroes_battle_tokens_sheet: { key: 'heroes_battle_tokens_sheet', src: assetUrl('heroes_battle_tokens_sheet.png'), cols: 4, rows: 2, pad: 0 },
  enemies_bosses_sheet: { key: 'enemies_bosses_sheet', src: assetUrl('enemies_bosses_sheet.png'), cols: 4, rows: 2, pad: 0 },
  vfx_sheet: { key: 'vfx_sheet', src: assetUrl('vfx_sheet.png'), cols: 4, rows: 2, pad: 0 },
  mythic_gear_sheet: { key: 'mythic_gear_sheet', src: assetUrl('mythic_gear_sheet.png'), cols: 4, rows: 2, pad: 0 },
  fish_sheet: { key: 'fish_sheet', src: assetUrl('fish_sheet.png'), cols: 4, rows: 1, pad: 0 },
};

export interface LoadedSlice {
  img: HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

const imageCache = new Map<AssetKey, HTMLImageElement>();
const errorSet = new Set<AssetKey>();
const loadingPromises = new Map<AssetKey, Promise<HTMLImageElement | null>>();

export function getLoadedImage(key: AssetKey): HTMLImageElement | null {
  return imageCache.get(key) ?? null;
}

export function isAssetMissing(key: AssetKey): boolean {
  return errorSet.has(key);
}

export function getMissingAssets(): string[] {
  return Array.from(errorSet).map((k) => ASSET_MANIFEST[k].src);
}

export function loadAsset(key: AssetKey): Promise<HTMLImageElement | null> {
  if (imageCache.has(key)) return Promise.resolve(imageCache.get(key)!);
  if (loadingPromises.has(key)) return loadingPromises.get(key)!;

  const spec = ASSET_MANIFEST[key];
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageCache.set(key, img);
      errorSet.delete(key);
      resolve(img);
    };
    img.onerror = () => {
      errorSet.add(key);
      resolve(null);
    };
    img.src = spec.src;
  });

  loadingPromises.set(key, promise);
  return promise;
}

export function preloadAllAssets(): Promise<void> {
  const keys = Object.keys(ASSET_MANIFEST) as AssetKey[];
  return Promise.all(keys.map((k) => loadAsset(k))).then(() => undefined);
}

/**
 * Dynamic slicing: cellW = img.naturalWidth / cols, cellH = img.naturalHeight / rows
 * with optional padding crop so sprites never clip or misalign.
 */
export function getSheetSlice(key: AssetKey, index: number): LoadedSlice | null {
  const img = imageCache.get(key);
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;
  const spec = ASSET_MANIFEST[key];
  const cellW = img.naturalWidth / spec.cols;
  const cellH = img.naturalHeight / spec.rows;
  const pad = spec.pad ?? 0;
  const total = spec.cols * spec.rows;
  const safeIdx = ((index % total) + total) % total;
  const col = safeIdx % spec.cols;
  const row = Math.floor(safeIdx / spec.cols);
  return {
    img,
    sx: col * cellW + pad,
    sy: row * cellH + pad,
    sw: cellW - pad * 2,
    sh: cellH - pad * 2,
  };
}

/**
 * Missing-Asset Guard: Draws a visible magenta/black badge showing the exact missing filename.
 * Never silently substitutes code shapes for missing PNGs.
 */
export function drawMissingAssetBadge(
  ctx: CanvasRenderingContext2D,
  filename: string,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = '#0f0a14';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ff00ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, Math.max(2, w - 3), Math.max(2, h - 3));
  ctx.fillStyle = '#ff00ff';
  ctx.font = `700 ${Math.max(9, Math.min(12, Math.floor(h * 0.22)))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const short = filename.split('/').pop() ?? filename;
  ctx.fillText(`MISSING: ${short}`, x + w / 2, y + h / 2);
  ctx.restore();
}

export function drawSheetCell(
  ctx: CanvasRenderingContext2D,
  key: AssetKey,
  index: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  whiteFlash = false
): boolean {
  const slice = getSheetSlice(key, index);
  if (!slice) {
    drawMissingAssetBadge(ctx, ASSET_MANIFEST[key].src, dx, dy, dw, dh);
    return false;
  }
  ctx.drawImage(slice.img, slice.sx, slice.sy, slice.sw, slice.sh, dx, dy, dw, dh);
  if (whiteFlash) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();
  }
  return true;
}
