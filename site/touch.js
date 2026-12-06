export function padActions(x, y) {
  return [
    ...(Math.abs(x) >= .26 ? [x < 0 ? 'left' : 'right'] : []),
    ...(Math.abs(y) >= .29 ? [y < 0 ? 'jump' : 'down'] : []),
  ];
}

export function screenPadActions(x, y, rotated) {
  return rotated ? padActions(y, -x) : padActions(x, y);
}

export function preventTouchZoom(doc, viewport, isTouchDevice) {
  let meta = doc.querySelector('meta[name="viewport"]');
  const viewportPolicy = meta.content;
  const root = doc.documentElement;
  const reset = doc.getElementById('reset-zoom');
  const field = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
  const zoomed = () => isTouchDevice() && viewport?.scale > 1.01;
  let lastTap;

  function update() {
    const show = zoomed();
    root.classList.toggle('zoomed', show);
    reset.hidden = !show;
    if (show) reset.style.transform = `translate(${viewport.offsetLeft}px, ${viewport.offsetTop}px) scale(${1 / viewport.scale})`;
    else reset.textContent = 'Reset zoom';
  }

  function resetViewport() {
    if (!zoomed()) return;
    const replacement = meta.cloneNode();
    replacement.content = viewportPolicy;
    meta.replaceWith(replacement);
    meta = replacement;
    update();
    if (zoomed()) reset.textContent = 'Pinch inward to zoom out';
  }

  const emptyMatchArea = event => root.classList.contains('touch-match') &&
    !event.target.closest(`${field}, button:not([data-touch]), a[href]`);
  const nonPassive = {passive: false};
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    doc.addEventListener(type, event => {
      if (isTouchDevice() && !zoomed()) event.preventDefault();
    }, nonPassive);
  }
  doc.addEventListener('touchmove', event => {
    lastTap = undefined;
    if (event.touches.length > 1 && !zoomed()) event.preventDefault();
  }, nonPassive);
  doc.addEventListener('touchstart', event => {
    if (!zoomed() && emptyMatchArea(event)) event.preventDefault();
  }, nonPassive);
  doc.addEventListener('touchend', event => {
    const previous = lastTap;
    lastTap = undefined;
    if (!zoomed() && emptyMatchArea(event)) {
      event.preventDefault();
      return;
    }
    if (event.touches.length || event.changedTouches.length !== 1 ||
        event.target.closest(`${field}, .touch-battle, #reset-zoom`)) return;
    const {clientX: x, clientY: y} = event.changedTouches[0];
    if (previous?.target === event.target && event.timeStamp - previous.time < 300 &&
        Math.hypot(x - previous.x, y - previous.y) < 24) event.preventDefault();
    else lastTap = {x, y, target: event.target, time: event.timeStamp};
  }, nonPassive);
  doc.addEventListener('touchcancel', () => { lastTap = undefined; });
  doc.addEventListener('dblclick', event => {
    if (isTouchDevice() && !event.target.closest(field)) event.preventDefault();
  });
  doc.addEventListener('focusout', event => {
    if (event.target.closest(field)) resetViewport();
  });
  reset.addEventListener('click', resetViewport);
  viewport?.addEventListener('resize', update);
  viewport?.addEventListener('scroll', update);
  update();
}

export function createTouchControls(root, send, rotated = () => false) {
  const pad = root.querySelector('.direction-pad');
  const buttons = [...root.querySelectorAll('[data-touch]')];
  const pointers = new Map();
  let padPointer = null;

  function update(id, actions) {
    const before = new Set([...pointers.values()].flat());
    if (actions.length) pointers.set(id, actions);
    else pointers.delete(id);
    const after = new Set([...pointers.values()].flat());
    for (const action of before) if (!after.has(action)) send(action, false);
    for (const action of after) if (!before.has(action)) send(action, true);
    for (const button of buttons) button.classList.toggle('held', after.has(button.dataset.touch));
  }

  function move(event) {
    const {left, top, width, height} = pad.getBoundingClientRect();
    update(event.pointerId, screenPadActions(2 * (event.clientX - left) / width - 1,
      2 * (event.clientY - top) / height - 1, rotated()));
  }

  root.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const control = event.target.closest('[data-touch]');
    const onPad = pad.contains(event.target);
    if (!onPad && !control) return;
    event.preventDefault();
    if (onPad) {
      if (padPointer !== null) return;
      padPointer = event.pointerId;
      pad.setPointerCapture(event.pointerId);
      move(event);
    } else {
      control.setPointerCapture(event.pointerId);
      update(event.pointerId, [control.dataset.touch]);
    }
  });
  pad.addEventListener('pointermove', event => {
    if (event.pointerId === padPointer) move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, event => {
    if (event.pointerId === padPointer) padPointer = null;
    if (pointers.has(event.pointerId)) update(event.pointerId, []);
  });
  root.addEventListener('contextmenu', event => event.preventDefault());
  return () => {
    padPointer = null;
    for (const id of pointers.keys()) update(id, []);
  };
}

export function scrollRotatedMenu(shell, enabled) {
  let drag;
  shell.addEventListener('touchstart', event => {
    drag = null;
    if (!enabled() || event.touches.length !== 1 ||
        event.target.closest('input, select, textarea, [contenteditable]')) return;
    const {clientX: x, clientY: y} = event.touches[0];
    drag = {x, y, active: false, row: event.target.closest('.arena-grid')};
  }, {passive: true});
  shell.addEventListener('touchmove', event => {
    if (!drag || !enabled() || event.touches.length !== 1) return;
    const {clientX: x, clientY: y} = event.touches[0];
    const dx = x - drag.x, dy = y - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < 7) return;
      drag.active = true;
      drag.sideways = drag.row && Math.abs(dy) > Math.abs(dx);
    }
    event.preventDefault();
    if (drag.sideways) drag.row.scrollLeft -= dy;
    else shell.scrollTop += dx;
    Object.assign(drag, {x, y});
  }, {passive: false});
  for (const type of ['touchend', 'touchcancel'])
    shell.addEventListener(type, () => { drag = null; });
}
