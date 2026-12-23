// The advent calendars' clock and memory (src/season/advent/): which day it is for a door, and which doors
// this visitor has opened. Small on purpose: the top bar's button (popup.js) reads it on every page to
// know whether today's door is waiting, before the calendar itself is ever loaded.
//
// A door opens on its own day by the visitor's clock: Christmas's 1 to 25 December; the New Year's
// 26 December (its day 1) to 1 January (day 7). Doors of days gone by can still be opened; the coming
// ones stay shut. Opened doors are kept per season and year (localStorage dc-advent-<season>-<year>).
// ?adventnow=2026-12-10 shows the calendars as on another day (kept for the visit, as ?season is;
// ?adventnow=off forgets it); at the New Year, ?nynow (the countdown's clock) is honoured too.

import { nyYear } from '../nyYear.js';

const ymd = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

let nowCache = null;
/** @returns {{ date: Date, asked: boolean }} the day the calendars are for */
export function adventNow() {
  if (nowCache) return nowCache;
  const q = new URLSearchParams(location.search);
  let asked = q.get('adventnow');
  try {
    if (asked === 'off') { sessionStorage.removeItem('dc-advent-now'); asked = null; }
    else if (asked) sessionStorage.setItem('dc-advent-now', asked);
    else asked = sessionStorage.getItem('dc-advent-now');
  } catch { /* private mode: for this page only */ }
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(asked || '');
  if (m) return (nowCache = { date: new Date(+m[1], +m[2] - 1, +m[3], 12), asked: true });
  const ny = Date.parse(q.get('nynow') ?? '');
  return (nowCache = { date: new Date(Number.isNaN(ny) ? Date.now() : ny), asked: !Number.isNaN(ny) });
}

/** The year a season's calendar is for: Christmas's December, the New Year's coming year. */
export function adventYear(season) {
  const { date, asked } = adventNow();
  if (season === 'newyear') {
    // (?nyyear, or the real clock: the theme's own year; a day asked for: that day's)
    let kept = null;
    try { kept = sessionStorage.getItem('dc-ny-year'); } catch { /* none */ }
    if (!asked || kept || new URLSearchParams(location.search).get('nyyear')) return nyYear();
    return date.getMonth() === 0 ? date.getFullYear() : date.getFullYear() + 1;
  }
  return date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear();
}

/** The date a door opens on. */
export function doorDate(season, day) {
  const y = adventYear(season);
  if (season === 'newyear') return day >= 7 ? new Date(y, 0, 1) : new Date(y - 1, 11, 25 + day);
  return new Date(y, 11, day);
}

/** -1 a door of a day gone by, 0 today's, 1 a door still to come. */
export function doorWhen(season, day) {
  const a = ymd(doorDate(season, day)), t = ymd(adventNow().date);
  return a < t ? -1 : a === t ? 0 : 1;
}

/** The number of today's door, or 0 if no door is today's. */
export function todaysDoor(season) {
  const n = season === 'newyear' ? 7 : 25;
  for (let d = 1; d <= n; d++) if (doorWhen(season, d) === 0) return d;
  return 0;
}

const key = (season) => `dc-advent-${season}-${adventYear(season)}`;

/** @returns {Set<number>} the doors this visitor has opened */
export function openedDoors(season) {
  try {
    const list = JSON.parse(localStorage.getItem(key(season)) || '[]');
    return new Set(Array.isArray(list) ? list.filter((n) => Number.isInteger(n)) : []);
  } catch { return new Set(); }
}

export function markOpened(season, day) {
  const set = openedDoors(season);
  set.add(day);
  try { localStorage.setItem(key(season), JSON.stringify([...set].sort((a, b) => a - b))); } catch { /* not kept */ }
}
