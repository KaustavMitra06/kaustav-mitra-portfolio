/**
 * Line icons, all drawn on a 24×24 box at stroke-width 1.25 so they sit in the
 * same visual family. `fill="none"` everywhere — these are drawings, not glyphs.
 */
export const ICON = {
  /** Two beamed eighth notes. */
  music: `<path d="M10.4 18.1V5.2l9.8-2.5v12.6"/><path d="M10.4 8.6l9.8-2.5"/><ellipse cx="7.5" cy="18.4" rx="3.1" ry="2.4" transform="rotate(-18 7.5 18.4)"/><ellipse cx="17.3" cy="15.9" rx="3.1" ry="2.4" transform="rotate(-18 17.3 15.9)"/>`,
  /** Goalkeeper glove: four fingers and a thumb off a cuff. */
  glove: `<path d="M5 11V6a1.6 1.6 0 013.2 0v4M8.2 10V4.6a1.6 1.6 0 013.2 0V10M11.4 10V5.2a1.6 1.6 0 013.2 0V10M14.6 11V7.4a1.6 1.6 0 013.2 0V13c0 4.4-2.6 7-6.4 7S5 17.4 5 13v-2"/>`,
  barbell: `<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>`,
  /** A straw hat: brim, crown, band. Not the Jolly Roger — that is a trademark. */
  strawHat: `<ellipse cx="12" cy="15.4" rx="9.4" ry="3"/><path d="M7 14.5V9.6a5 5 0 0110 0v4.9"/><path d="M7 11.3c1.6.9 3.1 1.3 5 1.3s3.4-.4 5-1.3"/>`,
  /** A real F1 car: front wing + endplate, nose, floor, halo bulge, rear wing on a pylon. */
  formulaOne: `<circle cx="6.6" cy="17.1" r="2.6"/><circle cx="17.7" cy="17.1" r="2.6"/><path d="M1.3 18.7h3.2M2.9 18.7v-1.5"/><path d="M2.5 17.1l2.3-1.6"/><path d="M9.2 18.2h5.9"/><path d="M4.8 15.5c1.7-.5 3.2-.7 4.6-.7l1.2-2.3h2.8l.8 2.4c1.5.2 2.9.5 4.1 1"/><path d="M18.8 15.6l.7-6.1"/><path d="M17 9.2h5.3M22.3 9.2v2.1M17 9.2v2.1"/>`,
  redCross: `<path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"/>`,
  terminal: `<path d="M3 5h18v12H3zM3 20h18"/><path d="M7 9l2 2-2 2M11 13h4"/>`,
} as const

export type IconName = keyof typeof ICON

/** The agent pointer. Its hotspot is the top-left tip, which the layout math assumes. */
export const POINTER = `<svg width="17" height="20" viewBox="0 0 17 20" aria-hidden="true"><path d="M1 1 L1 16 L5 12.3 L7.7 18.6 L10.4 17.4 L7.7 11.4 L13.2 11.4 Z" fill="currentColor" stroke="#000" stroke-width="1"/></svg>`

export function iconSvg(name: IconName): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`
}
