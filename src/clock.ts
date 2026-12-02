/**
 * The wall clock, as a pure function of a timezone and an instant.
 *
 * It lives in its own module with no DOM imports so a test can pin it to a
 * fixed instant and read the answer. The browser-side modules it would
 * otherwise sit in (`contact.ts` → `crew.ts` → `motion.ts`) call
 * `matchMedia()` at module scope, so importing any of them in Node throws —
 * which is how "the local time reads in his timezone" ended up asserting only
 * the *shape* `HH:MM`, a pattern that UTC and the test machine's own clock
 * both satisfy.
 */

/**
 * `HH:MM` in `timeZone`, 24-hour, zero-padded.
 *
 * `en-GB` is chosen for its 24-hour clock, not for its spelling, and
 * `hour12: false` states it rather than relying on the locale's default.
 * `Intl` resolves DST from the zone and the instant, so there is no summer
 * branch here and none is needed.
 */
export function localTime(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(now)
}
