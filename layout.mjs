import {transitionBox} from './studio.mjs';

const labels = {cash:'現金結餘', loans:'借還款', notes:'待辦備忘'};
const portrait = matchMedia('(orientation: portrait)');
const compact = matchMedia('(max-width: 700px)');
const storageKey = () => 'personalos-layout-v1-' + (compact.matches ? 'small-' : 'large-') + (portrait.matches ? 'portrait' : 'landscape');
let dispose = () => {};

export function bindLayout(grid, report) {
  dispose();
  dispose = () => {};
  if (!grid) return;
  const toggle = document.querySelector('[data-layout-toggle]');
  const tiles = Object.fromEntries([...grid.querySelectorAll('[data-module]')].map(el => [el.dataset.module, el]));
  const keys = Object.keys(tiles);
  const controls = document.querySelector('[data-layout-tools]');
  let order, wide, selected, editing = false, gesture, frame, timer;
  const controller = new AbortController();
  const listen = (target, type, fn, options = {}) => target.addEventListener(type, fn, {...options, signal:controller.signal});

  function paint(animate = false) {
    const before = animate && new Map(keys.map(k => [k, tiles[k].getBoundingClientRect()]));
    // Keep keyboard reading order aligned with the visual order.
    let anchor = grid.querySelector('details');
    for (const k of [...order].reverse()) {
      const tile = tiles[k];
      if (tile.nextElementSibling !== anchor) grid.insertBefore(tile, anchor);
      anchor = tile;
      tile.dataset.width = wide.has(k) ? 'wide' : 'normal';
      tile.toggleAttribute('data-selected', editing && k === selected);
    }
    if (before) for (const k of keys) transitionBox(tiles[k], before.get(k));
    controls.hidden = !editing;
    grid.toggleAttribute('data-editing', editing);
    toggle.setAttribute('aria-pressed', String(editing));
    toggle.textContent = editing ? '完成' : '編輯版面';
    controls.querySelector('output').textContent = labels[selected];
    controls.querySelector('[data-shift="-1"]').disabled = order[0] === selected;
    controls.querySelector('[data-shift="1"]').disabled = order.at(-1) === selected;
    controls.querySelector('[data-width]').textContent = wide.has(selected) ? '縮窄' : '加闊';
  }
  function restore() {
    finishGesture();
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey())); } catch {}
    order = [...new Set([...(Array.isArray(saved?.order) ? saved.order : []), ...keys])].filter(k => keys.includes(k));
    wide = new Set((Array.isArray(saved?.wide) ? saved.wide : (compact.matches ? keys : ['notes'])).filter(k => keys.includes(k)));
    selected = order[0];
    editing = false;
    paint();
  }
  function save() {
    try { localStorage.setItem(storageKey(), JSON.stringify({order, wide:[...wide]})); }
    catch { report('此瀏覽器未能保存版面'); }
  }
  function move(target) {
    if (!target || target === selected) return;
    const to = order.indexOf(target);
    order.splice(order.indexOf(selected), 1);
    order.splice(to, 0, selected);
    paint(true);
  }
  function edit(key) { selected = key; editing = true; paint(); }
  function finishGesture() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    if (gesture && grid.hasPointerCapture(gesture.id)) grid.releasePointerCapture(gesture.id);
    gesture = null;
    grid.removeAttribute('data-dragging');
  }
  listen(toggle, 'click', () => { editing = !editing; paint(); });
  listen(controls, 'click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-select')) { edit(order[(order.indexOf(selected)+1)%order.length]); return; }
    if (b.hasAttribute('data-width')) {
      if (wide.has(selected)) wide.delete(selected); else wide.add(selected);
      paint(true);
    } else move(order[order.indexOf(selected) + Number(b.dataset.shift)]);
    save();
  });
  listen(grid, 'pointerdown', e => {
    const tile = e.target.closest('[data-module]');
    if (!tile || !e.isPrimary || e.button !== 0 || (!editing && e.target.closest('button,a,input'))) return;
    const key = tile.dataset.module;
    const slots = order.map(k => tiles[k].getBoundingClientRect());
    gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, original:[...order], slots, scrollX, scrollY};
    if (editing) {
      edit(key);
      grid.setPointerCapture(e.pointerId);
    } else timer = setTimeout(() => edit(key), 450);
  });
  listen(window, 'pointermove', e => {
    if (e.pointerId !== gesture?.id) return;
    if (Math.hypot(e.clientX-gesture.x, e.clientY-gesture.y) < 8) return;
    clearTimeout(timer);
    if (!editing) { finishGesture(); return; }
    gesture.toX = e.clientX;
    gesture.toY = e.clientY;
    grid.setAttribute('data-dragging', '');
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      // FLIP moves painted tiles under a stationary finger. Hit-test the original slots.
      const x = gesture.toX + scrollX - gesture.scrollX;
      const y = gesture.toY + scrollY - gesture.scrollY;
      const index = gesture.slots.findIndex(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom);
      if (index >= 0) move(order[index]);
    });
  }, {passive:true});
  listen(window, 'pointerup', e => {
    if (e.pointerId !== gesture?.id) return;
    if (editing) save();
    finishGesture();
  });
  function cancel() {
    if (gesture) order = gesture.original;
    finishGesture();
    paint();
  }
  listen(grid, 'contextmenu', e => { if (editing && e.target.closest('[data-module]')) e.preventDefault(); });
  listen(window, 'pointercancel', cancel);
  listen(window, 'blur', cancel);
  listen(grid, 'click', e => {
    const tile = e.target.closest('[data-module]');
    if (editing && tile) { e.preventDefault(); e.stopImmediatePropagation(); edit(tile.dataset.module); }
  }, {capture:true});
  listen(controls, 'keydown', e => { if (e.key === 'Escape') { editing = false; paint(); toggle.focus(); } });
  for (const media of [portrait, compact]) listen(media, 'change', restore);
  listen(window, 'storage', e => { if (e.key === storageKey()) restore(); });
  dispose = () => { finishGesture(); controller.abort(); };
  restore();
}
