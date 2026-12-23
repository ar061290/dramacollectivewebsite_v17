// Aadi's IA tracker, from its Google Sheet (content/ia.json names it): plain strings, no DOM, so the
// page builder (tools/pages/build.mjs) writes the tracker at deploy with the same code the page
// (src/pages/ia.js) uses to write it again, live, whenever the Sheet changes.
// The Sheet is the owner's, viewable by anyone with its link, and changed from the IA widget (a Claude
// page) or in Google Sheets itself. Its "Steps" tab has one row a step: Subject, Step, Done (a tick
// box), Kind ("scrapped" for a turn in the road); a subject is listed where its first step is. Its
// "Info" tab has "Updated" and the date, written YYYY-MM-DD.
// Google answers a Sheet viewable by link as CSV, uncached, to any site (its "gviz" address).

/** The address that answers one tab of the Sheet as CSV. */
export const sheetCSV = (id, tab) => `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;

/** CSV, as Google writes it (every value in double quotes, "" for a quote), into rows of strings. */
export function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '') || 'subject';
const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A date written YYYY-MM-DD that is a real day, or null. */
export function realDay(s) {
  const m = YMD.exec(String(s ?? '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? m[0] : null;
}

/**
 * The tracker's subjects from the Steps tab's rows (header first), or null if they would not show
 * (no Subject, Step or Done column, or no step at all). A subject keeps the key and the reminder's
 * words ("what") it has in content/ia.json, matched by name; a new one gets a key from its name.
 * @param {string[][]} rows
 * @param {{ name: string, key: string, what?: string }[]} known
 */
export function subjectsFromRows(rows, known = []) {
  const head = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const col = { subject: head.indexOf('subject'), step: head.indexOf('step'), done: head.indexOf('done'), kind: head.indexOf('kind') };
  if (col.subject < 0 || col.step < 0 || col.done < 0) return null;
  const byName = new Map();
  const keys = new Set();
  for (const r of rows.slice(1)) {
    const name = (r[col.subject] ?? '').trim(), label = (r[col.step] ?? '').trim();
    if (!name || !label) continue;
    let s = byName.get(name);
    if (!s) {
      const k = known.find((x) => x.name === name);
      let key = k?.key ?? slug(name);
      while (keys.has(key)) key += '-2';
      keys.add(key);
      s = { key, name, ...(k?.what ? { what: k.what } : {}), steps: [] };
      byName.set(name, s);
    }
    const kind = col.kind < 0 ? '' : (r[col.kind] ?? '').trim().toLowerCase();
    s.steps.push({ label, done: /^(true|yes|1|x|✓|✔)$/i.test((r[col.done] ?? '').trim()), ...(kind ? { kind } : {}) });
  }
  return byName.size ? [...byName.values()] : null;
}

/** "Updated" from the Info tab's rows (no header: the first column says what, the second is the value). */
export function updatedFromRows(rows) {
  const r = rows.find((x) => (x[0] ?? '').trim().toLowerCase() === 'updated');
  return realDay(r?.[1]);
}

/** What the tracker shows, as a short mark (FNV-1a of it all): the same mark, the same tracker. */
export function trackerSig(ia) {
  const s = JSON.stringify([ia.person, ia.updated, ia.subjects.map((x) => [x.key, x.name, x.what ?? '', x.steps.map((t) => [t.label, t.done, t.kind ?? ''])])]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.4 8.4l3 3 6.2-6.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square"/></svg>';
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * The tracker: the count of steps done, its bar, and one column a subject, each step ticked or not.
 * A step marked "scrapped" (Math's first idea) is a turn in the road: once it is ticked, the steps
 * before it are shown as the idea left behind. The subject's Remind him (src/pages/ia.js) shows until
 * it is done; then, in its place, Congratulate him (the owner's call, 13 Dec 2026); both hidden until
 * scripts run.
 * @param {{ person: string, updated: string, subjects: { key: string, name: string, what?: string, steps: { label: string, done: boolean, kind?: string }[] }[] }} ia
 */
export function trackerHTML(ia) {
  const count = (steps) => [steps.filter((s) => s.done).length, steps.length];
  const [done, total] = count(ia.subjects.flatMap((s) => s.steps));
  const [y, m, d] = ia.updated.split('-').map(Number);
  const updated = `${d} ${MONTH_NAMES[m - 1]} ${y}`;
  const bar = (n, of, label, cls) => `<div class="${cls}" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${of}" aria-valuenow="${n}" aria-valuetext="${n} of ${of} ${of === 1 ? 'step' : 'steps'} done"><span style="--p: ${of ? n / of : 0}"></span></div>`;
  const col = (s) => {
    const [n, of] = count(s.steps);
    const turn = s.steps.findIndex((st) => st.kind === 'scrapped' && st.done);
    const steps = s.steps.map((st, i) => {
      const cls = ['ia-step', st.done ? 'is-done' : '', st.kind === 'scrapped' ? 'ia-step--scrapped' : '', turn > i ? 'is-left-behind' : ''].filter(Boolean).join(' ');
      return `    <li class="${cls}"><span class="ia-tick">${st.done ? TICK : ''}</span><span class="ia-step__label">${esc(st.label)}</span><span class="sr-only">: ${st.done ? 'done' : 'not done yet'}</span></li>`;
    });
    const what = esc(s.what ?? `${s.name} IA`);
    const remind = n < of
      ? `\n      <button class="ia-col__remind" type="button" data-ia-remind data-what="${what}" data-done="${n}" data-total="${of}" aria-label="Remind ${esc(ia.person)} about ${esc(s.name)}" hidden>Remind him</button>`
      : `\n      <button class="ia-col__remind ia-col__remind--cheer" type="button" data-ia-cheer data-what="${what}" data-done="${n}" data-total="${of}" aria-label="Congratulate ${esc(ia.person)} on ${esc(s.name)}" hidden>Congratulate him</button>`;
    return `<li class="ia-col${n === of ? ' is-complete' : ''}" data-subject="${esc(s.key)}">
  <header class="ia-col__head">
    <h2 class="ia-col__name">${esc(s.name)}</h2>
    <div class="ia-col__meta">
      <p class="ia-col__count"><span class="ia-col__done">${n}</span> / ${of}</p>${remind}
    </div>
  </header>
  ${bar(n, of, `${s.name}: steps done`, 'ia-bar ia-col__bar')}
  <ol class="ia-steps">
${steps.join('\n')}
  </ol>
</li>`;
  };
  return `<div class="ia-overall" data-ia-done="${done}" data-ia-total="${total}">
  <p class="ia-overall__count"><span class="ia-overall__n">${done}</span> of ${total} steps done</p>
  <p class="ia-overall__updated">Updated ${esc(updated)}</p>
</div>
${bar(done, total, 'All the IAs: steps done', 'ia-bar ia-overall__bar')}
<ul class="ia-grid">
${ia.subjects.map(col).join('\n')}
</ul>`;
}
