// The prototype's 3.2 s cycle at 0.75x. The entire effect shares this clock in CSS.
export const CYCLE_MS = 3200 / 0.75;
export const LANDING = 70;
export const CREST_HEIGHT = 8;
export const WAVE_CLIP = 184;

// Sample the damped wave once when generating CSS. The browser interpolates between
// poses of the same small SVG, with its baseline fixed to the bottom of the page.
export const crestAt = (percent: number) => {
  const t = Math.max(0, percent - LANDING) / (100 - LANDING);
  // Keep the initial speed but slow down more gradually, reaching 142px on each side.
  const distance = 192 * (1 - Math.exp(-1.34 * t));
  const width = 0.68 + 0.84 * t;
  const height = 1.22 * (1 - Math.exp(-28 * t)) * Math.exp(-1.55 * t);
  // Keep the colour through the peak, then soften it as the wave settles.
  const fade = Math.max(0, (t - 0.12) / 0.88);
  const opacity = Math.min(1, 30 * t) * (1 - fade * fade);
  return { distance, width, height, opacity };
};
