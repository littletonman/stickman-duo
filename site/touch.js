export function padActions(x, y) {
  return [
    ...(Math.abs(x) >= .26 ? [x < 0 ? 'left' : 'right'] : []),
    ...(Math.abs(y) >= .29 ? [y < 0 ? 'jump' : 'down'] : []),
  ];
}

export function createTouchControls(root, send) {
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
    update(event.pointerId, padActions(2 * (event.clientX - left) / width - 1, 2 * (event.clientY - top) / height - 1));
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
