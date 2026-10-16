'use strict';
// Dedicated native-resolution mugshots; gameplay/intro sprites retain their own art and anchors.
const MENU_PORTRAIT_CACHE: Record<string, HTMLCanvasElement> = Object.create(null);
function menuPortrait(boss: string, cleared = false): HTMLCanvasElement {
  const key = boss + (cleared ? ':clear' : '');
  if (MENU_PORTRAIT_CACHE[key]) return MENU_PORTRAIT_CACHE[key];
  const art = MENU_PORTRAIT_ART[boss];
  const palette = Object.fromEntries(art.colors.map((color, i) => {
    if (cleared) {
      const n = parseInt(color.slice(1), 16);
      const light = ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) * 0.55;
      color = '#' + [light * 0.85, light * 0.9, light + 16].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    }
    return [MENU_PORTRAIT_KEYS[i], color];
  }));
  return MENU_PORTRAIT_CACHE[key] = paint(56, 42, p => p.map(art.rows, 0, 0, palette), null);
}
