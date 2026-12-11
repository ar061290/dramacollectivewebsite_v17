// Christmas (src/season/christmas.js): the footer. A string of lights across its top (src/season/lights.js);
// a tree under the Instagram link, whose mark, in metallic gold, is the tree's star; CHIREC's mark and its
// words wrapped as presents; and presents lying along the footer's foot, to be picked up, thrown and
// dropped (src/season/verlet.js), sliding with a phone's tilt. One canvas over the footer (under nothing
// but the cursor), drawn only while the footer is on the screen.
import { setupPile } from './pile.js';


const TREE = `<svg viewBox="0 0 80 104" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="xmas-tree-g" x1="0" x2="1"><stop offset="0" stop-color="#1c5a37"/><stop offset=".5" stop-color="#2e8b57"/><stop offset="1" stop-color="#17482d"/></linearGradient>
  </defs>
  <rect x="34" y="84" width="12" height="16" rx="2" fill="#6b3f22"/>
  <path d="M40 8 L66 46 H54 L74 70 H58 L78 90 H2 L22 70 H6 L26 46 H14 Z" fill="url(#xmas-tree-g)"/>
  <path d="M22 44 Q40 54 58 42 M16 68 Q40 80 64 66" fill="none" stroke="#e9c46a" stroke-width="1.6" stroke-dasharray="3 3"/>
  <g class="xmas-tree__lights">
    <circle cx="30" cy="36" r="2.4" fill="#ff3b4e"/><circle cx="48" cy="30" r="2.4" fill="#fff4dc"/>
    <circle cx="26" cy="58" r="2.6" fill="#fff4dc"/><circle cx="52" cy="60" r="2.6" fill="#ff3b4e"/>
    <circle cx="40" cy="48" r="2.4" fill="#fff4dc"/><circle cx="18" cy="82" r="2.8" fill="#fff4dc"/>
    <circle cx="40" cy="74" r="2.8" fill="#fff4dc"/><circle cx="62" cy="82" r="2.8" fill="#fff4dc"/>
  </g>
</svg>`;
// the gold of the Instagram star (a gradient the mark's strokes are painted with: christmas.css)
const GOLD = `<svg class="xmas-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="xmas-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c2"/><stop offset=".35" stop-color="#e9c46a"/><stop offset=".6" stop-color="#b8862b"/><stop offset="1" stop-color="#ffe9a3"/></linearGradient>
</defs></svg>`;

export function setupFooter({ reduced, lite, phone, pointer, tilt }) {
  const footer = document.querySelector('footer.curtain');
  if (!footer) return () => {};
  const undo = [];
  document.body.insertAdjacentHTML('beforeend', GOLD);
  undo.push(() => document.querySelector('.xmas-defs')?.remove());

  // the tree, under each Instagram link of the footer's columns (the home page's are carried into it)
  for (const social of document.querySelectorAll('.curtain__social')) {
    const tree = document.createElement('span');
    tree.className = 'xmas-tree';
    tree.innerHTML = TREE;
    social.append(tree);
    social.classList.add('is-xmas-star');
    undo.push(() => { tree.remove(); social.classList.remove('is-xmas-star'); });
  }
  // CHIREC's mark and its words, wrapped
  const endorse = footer.querySelector('.endorsement');
  if (endorse) {
    const img = endorse.querySelector('img'), words = endorse.querySelector('span');
    const wrap = (el, cls) => {
      const box = document.createElement('span');
      box.className = `xmas-gift ${cls}`;
      el.replaceWith(box);
      box.append(el);
      box.insertAdjacentHTML('beforeend', '<span class="xmas-gift__bow" aria-hidden="true"></span>');
      undo.push(() => { box.replaceWith(el); });
    };
    if (img) wrap(img, 'xmas-gift--logo');
    if (words) wrap(words, 'xmas-gift--words');
  }

  // its string of lights, and the presents along its foot (src/season/pile.js)
  undo.push(setupPile(footer, { reduced, lite, phone, pointer, tilt, lights: true, heaps: lite ? [[0.16, 3]] : phone ? [[0.22, 3], [0.74, 3]] : [[0.1, 4], [0.47, 3], [0.82, 4]] }));
  footer.classList.add('is-xmas');
  undo.push(() => footer.classList.remove('is-xmas'));
  return () => { while (undo.length) undo.pop()(); };
}
