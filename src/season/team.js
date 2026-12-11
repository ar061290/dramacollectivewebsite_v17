// Christmas on the Core team page (src/season/christmas.js, loaded only there). The film at the foot of
// the page (the "Collective at work" strip) gets the footer's treatment: snow lying along its top edge,
// with a snowman's makings and a few presents in it (src/season/ground.js), and heaps of presents at its
// two ends (src/season/pile.js), all to be picked up and thrown. And a garden gnome with a slingshot
// (src/season/gnome.js), throwing snowballs at the team: at the grid while it is on the screen, sitting
// in the film's snow while that is. (The panel's lights and snow: src/season/christmas.js; the hats:
// src/season/photos.js.)
import { setupSnowGround } from './ground.js';
import { setupPile } from './pile.js';
import { setupGnome } from './gnome.js';

/** @returns {() => void} cleanup */
export function setupTeam(kit) {
  const cleanups = [];
  const win = document.querySelector('.reel__window');
  let line = null;
  if (win) {
    // the film's top edge, outside the window (which hides what is outside it while the film is held)
    line = document.createElement('div');
    line.className = 'xmas-reel-top';
    win.before(line);
    const heap = document.createElement('div');
    heap.className = 'xmas-reel-heap';
    line.append(heap);
    cleanups.push(() => { line.remove(); });
  }
  // (the gnome first: taking hold of him comes before a snowball or a present lying behind him)
  cleanups.push(setupGnome({ ...kit, line }));
  if (line) {
    cleanups.push(setupSnowGround([line], { ...kit, gifts: kit.lite ? 2 : 4 }));
    // (on a phone the film's words come down to its edge on the left: the presents only on the right;
    // elsewhere a heap at each end, the left one beside the gnome, who sits at the very edge)
    cleanups.push(setupPile(line.querySelector('.xmas-reel-heap'), { ...kit, heaps: kit.phone ? [[0.93, 3]] : [[Math.max(0.05, 175 / innerWidth), 3], [0.95, 3]], scale: kit.phone ? 0.5 : 0.7, foot: 9 }));
  }
  return () => { while (cleanups.length) { try { cleanups.pop()(); } catch (err) { console.warn(err); } } };
}
