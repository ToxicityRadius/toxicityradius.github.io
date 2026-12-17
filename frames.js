(() => {
  'use strict';
  const projects = Array.from(document.querySelectorAll('#work, .features .feature'));
  const desktop = matchMedia('(min-width: 860px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let raf = 0, previous = 0, goal = 0, position = 0;
  let direction = 0, lastWheel = 0, landed = 0;
  let settling = false, startTime = 0, startY = 0;

  function reset() {
    cancelAnimationFrame(raf);
    raf = previous = direction = 0;
    settling = false;
  }

  // Preserve the storyboard's 0.09 wheel easing at 60 Hz, independent of refresh rate.
  function tick(now) {
    if (document.hidden || document.querySelector('dialog[open]') ||
        Math.abs(scrollY - position) > 2) return reset();
    const dt = previous ? Math.min(64, now - previous) : 1000 / 60;
    previous = now;
    if (settling) {
      const progress = Math.max(0, Math.min(1, (now - startTime) / 540));
      position = goal + (startY - goal) * (1 - progress) ** 3;
    } else {
      position += (goal - position) * (1 - Math.pow(.91, dt * .06));
    }
    if (Math.abs(goal - position) < 1) position = goal;
    scrollTo({top: position, behavior: 'instant'});
    if (position === goal) {
      if (settling) landed = now;
      raf = previous = 0;
    } else {
      raf = requestAnimationFrame(tick);
    }
  }

  function wheel(event) {
    if (!desktop.matches || !event.cancelable || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        event.target.closest('dialog, .nav-links, select, textarea, [contenteditable]') ||
        document.querySelector('dialog[open], header.expanded') || document.fullscreenElement) {
      return reset();
    }

    const now = performance.now();
    const sign = Math.sign(event.deltaY);
    const pause = now - lastWheel;
    lastWheel = now;
    if (direction !== sign || (settling && (
      (pause > 135 && (!raf || now - startTime > 540)) || (!raf && now - landed > 220)
    ))) reset();
    event.preventDefault();
    // One sweep stops once. A reverse gesture can interrupt immediately.
    if (settling) return;
    if (!raf) position = goal = scrollY;
    direction = sign;
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const limit = document.documentElement.scrollHeight - innerHeight;
    goal = Math.max(0, Math.min(limit, goal + event.deltaY * units * .9));

    // Use layout coordinates so entry/exit transforms never move a stop.
    const next = (sign > 0 ? projects : projects.slice().reverse())
      .find(el => (el.offsetTop - scrollY) * sign > 3);
    if (next && next.offsetHeight <= innerHeight + 1) {
      const remaining = (next.offsetTop - goal) * sign;
      const fromFrame = projects.some(el => el.offsetHeight <= innerHeight + 1 &&
        Math.abs(el.offsetTop - scrollY) <= 64 && Math.abs(el.offsetTop - next.offsetTop) <= innerHeight + 2);
      if (remaining <= innerHeight * .36 || (fromFrame && remaining <= innerHeight - 56)) {
        goal = next.offsetTop;
        startTime = now;
        startY = position;
        settling = true;
      }
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // Only wheel input drives this loop. Anchors, touch, keyboard, history,
  // dialog scrolling and browser restoration retain their native behavior.
  addEventListener('wheel', wheel, { passive: false });
  for (const name of ['keydown', 'pointerdown', 'click', 'resize', 'popstate', 'pagehide', 'hashchange']) {
    addEventListener(name, reset, true);
  }
  desktop.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
})();
