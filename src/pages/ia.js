// Aadi's IA tracker (ia.html): the ticks are written into the page from content/ia.json by
// tools/pages/build.mjs, so this page only has one thing to do: Remind him, and Congratulate him.
// Each unfinished subject has Remind him; a finished one, in its place, Congratulate him, which goes the
// same two ways with congratulations instead (the owner's call, 13 Dec 2026). The first time, a popup asks the visitor's name, and the
// browser remembers it (localStorage), so every later press sends straight away; the note that says
// where it went offers to change the name. A reminder goes two ways at once (tools/ia/README.md):
// - a push to Aadi's phone through ntfy.sh, a free open-source push service: one JSON message posted
//   to its root, as text/plain so the browser makes a simple request (no preflight);
// - an email through FormSubmit (formsubmit.co), which forwards it to his inbox.
// If neither goes through, the note offers an email link instead. No limits of the site's own: a
// press while one is still going is ignored, nothing more.
// The top bar is the bare pages' (bare.css): the logo, the music's button and the light/dark switch.
import { bootPage } from '../site/boot.js';

const NTFY = 'https://ntfy.sh/';
const FORMSUBMIT = 'https://formsubmit.co/ajax/';
const KEY_NAME = 'dc-ia-name';
const TOAST_MS = 9000;

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: asked again next time */ } };
/** A name as typed, made safe to send: no control or direction characters, single spaces, at most 40 characters. */
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);

bootPage(() => setupRemind());

function setupRemind() {
  const dialog = document.querySelector('[data-ia-ask]');
  const buttons = [...document.querySelectorAll('[data-ia-remind], [data-ia-cheer]')];
  if (!dialog || !buttons.length) return undefined;
  const form = dialog.querySelector('[data-ia-ask-form]');
  const title = dialog.querySelector('[data-ia-ask-title]');
  const input = form.querySelector('input[name="name"]');
  const sendBtn = dialog.querySelector('[data-ia-ask-send]');
  const cancelBtn = dialog.querySelector('[data-ia-ask-cancel]');
  const toast = document.querySelector('[data-ia-toast]');
  const { person, ntfyTopic: topic, email } = dialog.dataset;
  const pageUrl = `${location.origin}${location.pathname}`;
  const sending = new Set();
  let pending = null; // the subject's button the popup is asking for (null: only changing the name)
  let toastTimer = 0;
  buttons.forEach((b) => { b.hidden = false; }); // scripts are on

  // ---- the note at the foot of the screen
  const hideToast = () => { toast.classList.remove('is-shown'); toastTimer = setTimeout(() => toast.replaceChildren(), 300); };
  const holdToast = () => clearTimeout(toastTimer);
  const restToast = () => { clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, TOAST_MS); };
  const showToast = (text, actions = [], stay = false) => {
    clearTimeout(toastTimer);
    const p = document.createElement('p');
    p.className = 'ia-toast__text';
    p.textContent = text;
    const row = document.createElement('p');
    row.className = 'ia-toast__actions';
    for (const a of actions) {
      const el = document.createElement(a.href ? 'a' : 'button');
      el.className = 'ia-toast__action';
      el.textContent = a.text;
      if (a.href) Object.assign(el, { href: a.href, target: '_blank', rel: 'noopener' });
      else { el.type = 'button'; el.addEventListener('click', a.onClick); }
      row.append(el);
    }
    toast.replaceChildren(p, ...(actions.length ? [row] : []));
    toast.classList.add('is-shown');
    if (!stay) restToast();
  };

  // ---- the words, the same for every way
  const about = (btn) => {
    const what = btn.dataset.what;
    const n = Number(btn.dataset.done), of = Number(btn.dataset.total);
    return { what, steps: `${n} of ${of} ${of === 1 ? 'step' : 'steps'} done`, cheer: btn.hasAttribute('data-ia-cheer') };
  };
  // (what a reminder says, and what congratulations say)
  const words = (name, { what, steps, cheer }) => (cheer
    ? { title: `${what}: congratulations from ${name}`, push: `${name} says congratulations on finishing your ${what}! Tap to open the tracker.`, subject: `IA congratulations from ${name}: your ${what}`, text: `${name} says congratulations on finishing your ${what}!`, note: `your congratulations on his ${what}`, short: 'IA congratulations' }
    : { title: `${what}: a reminder from ${name}`, push: `${name} is reminding you to work on your ${what} (${steps}). Tap to open the tracker.`, subject: `IA reminder from ${name}: your ${what}`, text: `${name} is reminding you to work on your ${what} (${steps}).`, note: `your reminder about his ${what}`, short: 'IA reminder' });
  const mailto = (name, a) => `mailto:${email}?subject=${encodeURIComponent(`${words(name, a).short} from ${name}`)}&body=${encodeURIComponent(`Hi ${person}, ${a.cheer ? `${name} here: congratulations on finishing your ${a.what}!` : `${name} here: a reminder to work on your ${a.what} (${a.steps}).`}\n\n${pageUrl}`)}`;

  // ---- the two ways; each answers true once it has the reminder
  const push = async (name, a, signal) => {
    const w = words(name, a);
    const res = await fetch(NTFY, {
      method: 'POST',
      // JSON to the root, as text/plain: a simple request, no preflight; ntfy reads the topic from the body
      body: JSON.stringify({
        topic,
        title: w.title,
        message: w.push,
        tags: [a.cheer ? 'tada' : 'books'],
        priority: 4,
        click: pageUrl,
      }),
      mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal,
    });
    if (!res.ok) throw new Error(`ntfy answered ${res.status}`);
    return true;
  };
  const mail = async (name, a, signal) => {
    const w = words(name, a);
    // FormSubmit knows the form by the page's address (it is sent as the referrer, the origin only);
    // the address goes into the path as it is (the builder lets through only letters, digits and . + - _)
    const res = await fetch(FORMSUBMIT + email, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: w.subject,
        _template: 'box',
        _captcha: 'false',
        name,
        message: `${w.text}\n\nThe tracker: ${pageUrl}`,
      }),
      mode: 'cors', credentials: 'omit', cache: 'no-store', signal,
    });
    const out = await res.json().catch(() => null);
    // the very first one comes back unsent: FormSubmit has emailed Aadi a link to activate the form
    if (!res.ok || String(out?.success) !== 'true') throw new Error(`FormSubmit said ${out?.message ?? res.status}`);
    return true;
  };
  const send = async (btn, name) => {
    if (sending.has(btn)) return; // a press while this one is still going
    sending.add(btn);
    btn.setAttribute('aria-busy', 'true');
    const a = about(btn);
    showToast(`Sending ${words(name, a).note}…`, [], true);
    const abort = new AbortController();
    const giveUp = setTimeout(() => abort.abort(), 12_000);
    const ways = [push(name, a, abort.signal), mail(name, a, abort.signal)];
    const [p, m] = (await Promise.allSettled(ways)).map((r) => {
      if (r.status === 'rejected') console.warn('Remind him: one way did not go through', r.reason);
      return r.status === 'fulfilled' && r.value === true;
    });
    clearTimeout(giveUp);
    sending.delete(btn);
    btn.removeAttribute('aria-busy');
    if (p || m) {
      const where = p && m ? 'phone and email' : p ? 'phone' : 'email';
      showToast(`Sent to ${person}’s ${where}: ${words(name, a).note}.`, [{ text: `Not ${name}?`, onClick: () => ask(null) }]);
    } else {
      showToast('That didn’t go through just now.', [{ text: 'Email him instead', href: mailto(name, a) }]);
    }
  };

  // ---- the popup: asks the name the first time (or when the visitor changes it)
  const ask = (btn) => {
    pending = btn;
    const cheer = btn?.hasAttribute('data-ia-cheer');
    title.textContent = btn ? (cheer ? `Congratulate ${person} on his ${btn.dataset.what}` : `Remind ${person} about his ${btn.dataset.what}`) : 'Who’s sending these?';
    sendBtn.textContent = btn ? (cheer ? 'Send congratulations' : 'Send the reminder') : 'Save';
    input.value = btn ? '' : cleanName(read(KEY_NAME));
    holdToast();
    dialog.showModal();
    input.focus();
  };
  const onSubmit = (e) => {
    e.preventDefault();
    const name = cleanName(input.value);
    if (!name) { input.value = ''; input.reportValidity(); input.focus(); return; }
    write(KEY_NAME, name);
    dialog.close();
    const btn = pending;
    pending = null;
    if (btn) send(btn, name);
    else showToast(`What you send now says it’s from ${name}.`);
  };
  // (the browser gives the focus back to whatever opened the popup)
  const onClose = () => {
    if (toast.classList.contains('is-shown')) restToast();
    pending = null;
  };
  const onCancel = () => dialog.close();
  // a press on the dim backdrop around the popup closes it, as Escape does
  const onBackdrop = (e) => { if (e.target === dialog) dialog.close(); };
  const onRemind = (e) => {
    const btn = e.currentTarget;
    const name = cleanName(read(KEY_NAME));
    if (name) send(btn, name);
    else ask(btn);
  };

  buttons.forEach((b) => b.addEventListener('click', onRemind));
  form.addEventListener('submit', onSubmit);
  cancelBtn.addEventListener('click', onCancel);
  dialog.addEventListener('close', onClose);
  dialog.addEventListener('click', onBackdrop);
  toast.addEventListener('pointerenter', holdToast);
  toast.addEventListener('pointerleave', restToast);
  toast.addEventListener('focusin', holdToast);
  toast.addEventListener('focusout', restToast);
  return () => {
    clearTimeout(toastTimer);
    buttons.forEach((b) => b.removeEventListener('click', onRemind));
    form.removeEventListener('submit', onSubmit);
    cancelBtn.removeEventListener('click', onCancel);
    dialog.removeEventListener('close', onClose);
    dialog.removeEventListener('click', onBackdrop);
    toast.removeEventListener('pointerenter', holdToast);
    toast.removeEventListener('pointerleave', restToast);
    toast.removeEventListener('focusin', holdToast);
    toast.removeEventListener('focusout', restToast);
  };
}
