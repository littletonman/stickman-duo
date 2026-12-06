export function padActions(x, y, previous = []) {
  return [
    ...(x <= (previous.includes('left') ? -.17 : -.32) ? ['left'] : []),
    ...(x >= (previous.includes('right') ? .17 : .32) ? ['right'] : []),
    ...(y <= (previous.includes('jump') ? -.22 : -.57) ? ['jump'] : []),
    ...(y >= (previous.includes('down') ? .22 : .57) ? ['down'] : []),
  ];
}

function logicalOffset(x, y, rotated) {
  return rotated ? [y, -x] : [x, y];
}

export function screenPadActions(x, y, rotated, previous) {
  return padActions(...logicalOffset(x, y, rotated), previous);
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

export function createTouchControls(root, send, {rotated = () => false, enabled = () => true} = {}) {
  const doc = root.ownerDocument;
  const pad = root.querySelector('.joystick-zone');
  const ring = root.querySelector('.joystick-ring');
  const buttons = [...root.querySelectorAll('[data-touch]')];
  const contacts = new Map();
  const radius = 32;
  let stick, held = new Set();

  function sync() {
    const next = new Set([...contacts.values()].flatMap(contact => contact.actions));
    for (const action of held) if (!next.has(action)) send(action, false);
    for (const action of next) if (!held.has(action)) send(action, true);
    held = next;
    for (const button of buttons) button.classList.toggle('held', held.has(button.dataset.touch));
  }

  function remove(id) {
    if (stick?.id === id) {
      stick = undefined;
      ring.hidden = true;
    }
    contacts.delete(id);
  }

  function reset() {
    for (const id of contacts.keys()) remove(id);
    sync();
  }

  function reconcile(touches) {
    if (!enabled()) reset();
    const active = new Set(Array.from(touches, touch => touch.identifier));
    for (const id of contacts.keys()) if (!active.has(id)) remove(id);
  }

  function moveStick(touch, time) {
    const dx = (touch.clientX - stick.x) / radius, dy = (touch.clientY - stick.y) / radius;
    const [x, y] = logicalOffset(dx, dy, rotated());
    const distance = Math.hypot(x, y);
    const scale = radius / Math.max(1, distance);
    ring.style.setProperty('--knob-x', `${x * scale}px`);
    ring.style.setProperty('--knob-y', `${y * scale}px`);
    stick.actions = screenPadActions(dx, dy, rotated(), stick.actions);
    if (distance < .22) {
      stick.flickFrom = undefined;
      stick.flicked = false;
      return false;
    }
    stick.flickFrom ??= time;
    if (stick.flicked || time - stick.flickFrom > 105 || Math.abs(x) < 1.45 ||
        Math.abs(x) < 2 * Math.abs(y)) return false;
    stick.flicked = true;
    return true;
  }

  doc.addEventListener('touchstart', event => {
    reconcile(event.touches);
    if (enabled()) for (const touch of event.changedTouches) {
      const {identifier: id, clientX: x, clientY: y, target} = touch;
      remove(id);
      if (!stick && pad.contains(target)) {
        const rect = pad.getBoundingClientRect();
        const [left, top] = rotated() ? [y - rect.top, rect.right - x] : [x - rect.left, y - rect.top];
        stick = {id, x, y, actions: [], flicked: false};
        contacts.set(id, stick);
        for (const [name, value] of Object.entries({left, top, 'knob-x': 0, 'knob-y': 0}))
          ring.style.setProperty(`--${name}`, `${value}px`);
        ring.hidden = false;
      } else {
        const button = target.closest('[data-touch]');
        if (buttons.includes(button)) contacts.set(id, {button, actions: [button.dataset.touch]});
      }
    }
    sync();
  }, {capture: true, passive: true});

  doc.addEventListener('touchmove', event => {
    reconcile(event.touches);
    let dash = false;
    for (const touch of event.changedTouches) {
      const contact = contacts.get(touch.identifier);
      if (!contact) continue;
      if (contact === stick) dash = moveStick(touch, event.timeStamp);
      else if (!contact.button.contains(doc.elementFromPoint(touch.clientX, touch.clientY))) remove(touch.identifier);
    }
    sync();
    if (dash) {
      send('dash', true);
      send('dash', false);
    }
  }, {capture: true, passive: true});

  for (const type of ['touchend', 'touchcancel']) doc.addEventListener(type, event => {
    for (const touch of event.changedTouches) remove(touch.identifier);
    reconcile(event.touches);
    sync();
  }, {capture: true, passive: true});
  doc.addEventListener('pointercancel', event => {
    if (event.pointerType === 'touch' && contacts.size) reset();
  }, {capture: true});
  root.addEventListener('contextmenu', event => event.preventDefault());
  return reset;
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
