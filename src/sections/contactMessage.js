// "Send a message" (the leads' contact cards on Contact us and Become a sponsor, and Apply now; the
// buttons and the popup are written by tools/pages/build.mjs): the popup asks who it is for (a switch:
// one lead, the other, or both; opened on the lead whose button it was), the subject, the message, the
// sender's name and how to reach them, and sends it the ways the IA tracker's reminders go
// (src/pages/ia.js), to each one it is for:
// - an email through FormSubmit (formsubmit.co) to the lead's own address (the first one to an address
//   is held back while FormSubmit asks its owner, by email, to activate: one click);
// - to Aadi, a push to his phone as well, through ntfy.sh (the tracker's topic, data-ntfy-topic).
// If neither goes through, the note offers an email with it all written in. The sender's name and way
// to reach them are kept in their browser for the next time.
const NTFY = 'https://ntfy.sh/';
const FORMSUBMIT = 'https://formsubmit.co/ajax/';
const KEEP = 'dc-message-from';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @returns {() => void} cleanup */
export function setupContactMessages() {
  const dialog = document.querySelector('[data-msg-ask]');
  const buttons = [...document.querySelectorAll('[data-write]')];
  if (!dialog || !buttons.length) return () => {};
  const form = dialog.querySelector('[data-msg-form]');
  const title = dialog.querySelector('[data-msg-title]');
  const cancel = dialog.querySelector('[data-msg-cancel]');
  const toast = document.querySelector('[data-msg-toast]');
  const field = (name) => form.querySelector(`[name="${name}"]`);
  const choices = [...form.querySelectorAll('input[name="to"]')];
  const pageUrl = `${location.origin}${location.pathname}`;
  let toastTimer = 0;
  // who it goes to: the leads the switch is on (both: every one)
  const people = choices.filter((c) => c.value !== 'both').map((c) => ({ email: c.value, person: c.dataset.person, topic: c.dataset.ntfyTopic || null }));
  const chosen = () => {
    const v = choices.find((c) => c.checked)?.value ?? 'both';
    return v === 'both' ? people : people.filter((q) => q.email === v);
  };
  const names = (list) => (list.length > 1 ? `${list.slice(0, -1).map((q) => q.person).join(', ')} and ${list.at(-1).person}` : list[0]?.person ?? '');
  const retitle = () => {
    const list = chosen();
    title.textContent = `Send ${names(list)} a message`;
    // (the knob slides under the one chosen)
    form.querySelector('.msg-ask__switch')?.style.setProperty('--at', String(Math.max(0, choices.findIndex((c) => c.checked))));
  };

  // ---- the note at the foot of the screen
  const showToast = (text, link = null, stay = false) => {
    clearTimeout(toastTimer);
    const p = document.createElement('p');
    p.className = 'ia-toast__text';
    p.textContent = text;
    const parts = [p];
    if (link) {
      const row = document.createElement('p');
      row.className = 'ia-toast__actions';
      const a = Object.assign(document.createElement('a'), { className: 'ia-toast__action', href: link.href, textContent: link.text });
      row.append(a);
      parts.push(row);
    }
    toast.replaceChildren(...parts);
    toast.classList.add('is-shown');
    if (!stay) toastTimer = setTimeout(() => toast.classList.remove('is-shown'), link ? 9000 : 5000);
  };

  // ---- the two ways; each answers true once it has the message
  const push = async (m, signal) => {
    const res = await fetch(NTFY, {
      method: 'POST',
      // JSON to the root, as text/plain: a simple request, no preflight; ntfy reads the topic from the body
      body: JSON.stringify({
        topic: m.topic,
        title: `${m.subject}: a message from ${m.from}`,
        message: `${m.message}\n\nTo reach ${m.from}: ${m.reach}`,
        tags: ['envelope'],
        priority: 4,
        click: pageUrl,
      }),
      mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal,
    });
    if (!res.ok) throw new Error(`ntfy answered ${res.status}`);
    return true;
  };
  const mail = async (m, signal) => {
    const res = await fetch(FORMSUBMIT + m.email, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: `${m.subject} (a message from the website)`,
        _template: 'box',
        _captcha: 'false',
        ...(EMAIL.test(m.reach) ? { _replyto: m.reach } : {}),
        name: m.from,
        'how to reach them': m.reach,
        message: m.message,
        'sent from': pageUrl,
      }),
      mode: 'cors', credentials: 'omit', cache: 'no-store', signal,
    });
    const out = await res.json().catch(() => null);
    if (!res.ok || String(out?.success) !== 'true') throw new Error(`FormSubmit said ${out?.message ?? res.status}`);
    return true;
  };
  const mailto = (list, m) => `mailto:${list.map((q) => q.email).join(',')}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(`${m.message}\n\n${m.from}\n${m.reach}`)}`;

  // (each one it is for, both ways at once; true once either has it)
  const sendTo = async (q, m, signal) => {
    const ways = [q.topic ? push({ ...m, ...q }, signal) : Promise.resolve(false), mail({ ...m, ...q }, signal)];
    const got = (await Promise.allSettled(ways)).map((r) => {
      if (r.status === 'rejected') console.warn(`Send a message to ${q.person}: one way did not go through`, r.reason);
      return r.status === 'fulfilled' && r.value === true;
    });
    return got.some(Boolean);
  };
  const send = async (list, m) => {
    showToast(`Sending your message to ${names(list)}…`, null, true);
    const abort = new AbortController();
    const giveUp = setTimeout(() => abort.abort(), 12_000);
    const got = await Promise.all(list.map((q) => sendTo(q, m, abort.signal)));
    clearTimeout(giveUp);
    const sent = list.filter((_, i) => got[i]), missed = list.filter((_, i) => !got[i]);
    if (sent.length && !missed.length) {
      showToast(`Sent to ${names(sent)}. You’ll hear back at ${m.reach}.`);
      field('subject').value = '';
      field('message').value = '';
    } else if (sent.length) {
      showToast(`Sent to ${names(sent)}, but not to ${names(missed)} just now.`, { text: `Email ${names(missed)} instead`, href: mailto(missed, m) });
    } else {
      showToast('That didn’t go through just now.', { text: `Email ${names(list)} instead`, href: mailto(list, m) });
    }
  };

  // ---- the popup
  const open = (btn) => {
    const on = choices.find((c) => c.value === btn.dataset.write) ?? choices.find((c) => c.value === 'both') ?? choices[0];
    if (on) on.checked = true;
    retitle();
    try {
      const kept = JSON.parse(localStorage.getItem(KEEP) || 'null');
      if (kept && !field('from').value) field('from').value = kept.from || '';
      if (kept && !field('reach').value) field('reach').value = kept.reach || '';
    } catch { /* no storage: asked afresh */ }
    dialog.showModal();
    field('subject').focus();
  };
  const onSubmit = (e) => {
    e.preventDefault();
    const list = chosen();
    if (!list.length) return;
    const m = { subject: field('subject').value.trim(), message: field('message').value.trim(), from: field('from').value.trim(), reach: field('reach').value.trim() };
    if (!m.subject || !m.message || !m.from || !m.reach) { form.reportValidity(); return; }
    try { localStorage.setItem(KEEP, JSON.stringify({ from: m.from, reach: m.reach })); } catch { /* not kept */ }
    dialog.close();
    send(list, m);
  };
  const onCancel = () => dialog.close();
  // (a click on the backdrop, outside the popup, closes it)
  const onBackdrop = (e) => { if (e.target === dialog) dialog.close(); };
  const onOpen = (e) => open(e.currentTarget);
  form.addEventListener('submit', onSubmit);
  form.addEventListener('change', retitle);
  cancel?.addEventListener('click', onCancel);
  dialog.addEventListener('click', onBackdrop);
  buttons.forEach((b) => b.addEventListener('click', onOpen));
  return () => {
    clearTimeout(toastTimer);
    form.removeEventListener('submit', onSubmit);
    form.removeEventListener('change', retitle);
    cancel?.removeEventListener('click', onCancel);
    dialog.removeEventListener('click', onBackdrop);
    buttons.forEach((b) => b.removeEventListener('click', onOpen));
  };
}
