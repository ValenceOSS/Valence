const HOUR_MS = 60 * 60 * 1000;

const FROM = Date.parse('2026-12-15T18:00:00.000Z');

const GUIDE_HOURS = { from: FROM, now: FROM + 0.7 * HOUR_MS, until: FROM + 3 * HOUR_MS } as const;

export { GUIDE_HOURS };
