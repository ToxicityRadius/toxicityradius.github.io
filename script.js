(() => {
  'use strict';
  const qs = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const mobile = matchMedia('(max-width: 759px)');
  const header = qs('header');
  const toggle = qs('.menu-toggle');

  function setMenu(open, restore = false) {
    header.classList.toggle('expanded', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstChild.textContent = open ? 'Close' : 'Menu';
    if (restore) toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('expanded')));
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) setMenu(false, true);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) setMenu(false);
  });
  const heroName = qs('#name');
  if (heroName) {
    const brandObserver = new IntersectionObserver(([entry]) => {
      header.classList.toggle('past-name',entry.boundingClientRect.bottom <= 0);
    });
    brandObserver.observe(heroName);
  }
  let previous = 0;
  function updateNav() {
    const y = Math.max(0, window.scrollY);
    header.classList.toggle('solid', y > 24);
    if (y < 110 || y < previous - 5 || header.classList.contains('expanded')) {
      header.classList.remove('away');
    } else if (y > previous + 5) {
      header.classList.add('away');
    }
    if (Math.abs(y - previous) > 5) previous = y;
  }
  updateNav();
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('pageshow', updateNav);
  window.addEventListener('hashchange', () => header.classList.remove('away'));

  const viewer = qs('#cv-viewer');
  if (viewer.showModal) {
    const content = viewer.querySelector('.cv-content');
    const pageButtons = viewer.querySelectorAll('[data-page]');
    const reading = viewer.querySelector('.cv-reading');
    const mode = viewer.querySelector('.cv-mode');
    function setReading(active) {
      reading.hidden = !active;
      content.hidden = active;
      viewer.classList.toggle('reading', active);
      mode.textContent = active ? 'View pages' : 'Read text';
      if (!active) readPage();
    }
    mode.addEventListener('click', () => setReading(reading.hidden));
    let pageNumber = 0;
    function readPage() {
      const pane = content.querySelector('.cv-pages');
      if (!pane) return;
      const pages = pane.querySelectorAll('img');
      const center = pane.getBoundingClientRect().top + pane.clientHeight / 2;
      const current = Array.from(pages).findIndex(p => p.getBoundingClientRect().bottom >= center);
      pageNumber = current < 0 ? pages.length - 1 : current;
      const label = 'Page ' + (pageNumber+1) + ' of ' + pages.length;
      const output = viewer.querySelector('output');
      if (output.value !== label) output.value = label;
      for (const button of pageButtons) {
        const to = pageNumber + Number(button.dataset.page);
        button.setAttribute('aria-disabled', String(to < 0 || to >= pages.length));
      }
    }
    content.addEventListener('scroll', readPage, true);
    new ResizeObserver(readPage).observe(content);
    pageButtons.forEach(button => button.addEventListener('click', () => {
      const image = content.querySelectorAll('img')[pageNumber + Number(button.dataset.page)];
      if (!image) return;
      const pane = content.querySelector('.cv-pages');
      pane.scrollTop += image.getBoundingClientRect().top - pane.getBoundingClientRect().top - 10;
      readPage();
    }));
    let opener;
    document.querySelectorAll('[data-cv]').forEach(trigger => {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        opener = trigger;
        setMenu(false);
        content.replaceChildren(viewer.querySelector('#cv-pages').content.cloneNode(true));
        updateZoomLabel(false);
        setReading(mobile.matches);
        viewer.showModal();
        reading.scrollTop = 0;
        readPage();
      });
    });
    const scaleButton = viewer.querySelector('.cv-scale');
    function updateZoomLabel(zoomed) {
      scaleButton.querySelector('span').textContent = zoomed ? 'Fit page' : 'Zoom in';
      scaleButton.classList.toggle('zoomed',zoomed);
    }
    function toggleZoom(event) {
      const pages = content.querySelector('.cv-zoom');
      if (!pages) return;
      const pane = pages.parentElement;
      // Anchor the current sheet, excluding the fixed gap between sheets.
      const pointer = event.detail && event.target.tagName === 'IMG';
      const sheet = pointer ? event.target : pages.children[pageNumber];
      const before = sheet.getBoundingClientRect();
      const area = pane.getBoundingClientRect();
      const y = pointer ? event.clientY : area.top + 10;
      const zoomed = pages.getAttribute('aria-pressed') !== 'true';
      pages.setAttribute('aria-pressed', String(zoomed));
      updateZoomLabel(zoomed);
      const after = sheet.getBoundingClientRect();
      pane.scrollLeft = pointer && zoomed
        ? pane.scrollLeft + after.left + (event.clientX - before.left) * after.width / before.width - event.clientX
        : 0;
      const fraction = Math.max(0, (y - before.top) / before.height);
      pane.scrollTop += after.top + (pointer || zoomed ? fraction * after.height : 0) - y;
      readPage();
    }
    scaleButton.addEventListener('click',toggleZoom);
    content.addEventListener('click', event => {
      if (event.target.closest('.cv-zoom')) toggleZoom(event);
    });
    viewer.addEventListener('close', () => {
      // A rapid reopen can precede the previous dialog's queued close event.
      if (viewer.open) return;
      content.replaceChildren();
      // The navigation may have switched layout while the CV was open.
      const target = mobile.matches && header.contains(opener) ? toggle : opener;
      target?.focus({ preventScroll: true });
    });
  }

  const saveData = () => navigator.connection?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches;
  const films = [...document.querySelectorAll('.film video')];
  const pagePauses = new WeakSet();
  function pauseFilm(video) {
    if (!video.paused) {
      pagePauses.add(video);
      video.pause();
    }
  }
  function isolateFilm(video) {
    for (const other of films) if (other !== video) pauseFilm(other);
  }
  function addFilmControls(video) {
    const film = video.closest('.film');
    const actions = document.createElement('div');
    actions.className = 'film-actions';
    actions.innerHTML = `
      <button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg><span></span></button>
      <button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg><span>Expand</span></button>`;
    const [sound, expand] = actions.querySelectorAll('button');
    film.append(actions);
    const updateSound = () => {
      const quiet = video.muted || !video.volume;
      video.loop = quiet;
      sound.querySelector('span').textContent = quiet ? 'Play with sound' : video.ended ? 'Replay' : 'Mute';
      sound.title = quiet ? 'Restart with narration' : '';
    };
    sound.addEventListener('click', () => {
      if (!video.muted && video.volume && !video.ended) {
        video.muted = true;
        return;
      }
      isolateFilm(video);
      video.currentTime = 0;
      if (!video.volume) video.volume = 1;
      video.muted = false;
      video.play().catch(() => video.focus());
    });
    for (const event of ['volumechange','ended','play']) video.addEventListener(event, updateSound);
    updateSound();
    expand.addEventListener('click', async () => {
      const playing = !video.paused;
      try {
        if (document.fullscreenElement === film) await document.exitFullscreen();
        else if (document.fullscreenEnabled) await film.requestFullscreen();
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        else await video.requestFullscreen();
        // Preserve playback across mobile fullscreen transitions.
        if (playing && video.paused && !document.hidden) await video.play();
      } catch { video.focus(); }
    });
    document.addEventListener('fullscreenchange', () => {
      expand.querySelector('span').textContent = document.fullscreenElement === film ? 'Collapse' : 'Expand';
    });
  }
  for (const video of document.querySelectorAll('video')) {
  const figure = video.closest('figure');
  const desktopPoster = video.poster;
  const expand = figure?.querySelector('.theater-toggle');
  if (expand) {
    const intro = expand.closest('.case-intro');
    const setWide = (wide, align=true) => {
      intro.classList.toggle('wide',wide);
      expand.setAttribute('aria-expanded',String(wide));
      expand.querySelector('span').textContent = wide ? 'Collapse' : 'Expand';
      if (!align) return;
      (wide ? figure : intro).scrollIntoView({block:wide ? 'start' : 'center',behavior:'instant'});
      // Align the expanded player just below the navigation, even on tall tablets.
      previous = window.scrollY;
      header.classList.toggle('solid', previous > 24);
      header.classList.remove('away');
      if (!reduced.matches) figure.animate([{opacity:.7},{opacity:1}],{duration:190,easing:'ease-out'});
    };
    expand.hidden = false;
    expand.addEventListener('click', () => setWide(!intro.classList.contains('wide')));
    mobile.addEventListener('change', () => {
      if (!mobile.matches || !intro.classList.contains('wide')) return;
      if (document.activeElement === expand) video.focus({preventScroll:true});
      setWide(false,false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || document.fullscreenElement || document.querySelector('dialog[open]') ||
          !intro.classList.contains('wide') || !figure.contains(document.activeElement)) return;
      setWide(false);
      expand.focus({preventScroll:true});
    });
  }
  const playButton = figure?.querySelector('.play-short');
  if (playButton) {
    const updateButton = () => {
      playButton.querySelector('span').textContent = video.paused ? 'Play walkthrough (0:40)' : 'Pause walkthrough';
      playButton.querySelector('path').setAttribute('d', video.paused ? 'M1 1 15 9 1 17Z' : 'M1 1H5V17H1Z M11 1H15V17H11Z');
    };
    playButton.addEventListener('click', () => {
      if (!video.paused) return video.pause();
      video.scrollIntoView({ block: 'center' });
      video.play().catch(() => video.focus());
    });
    video.addEventListener('play', updateButton);
    video.addEventListener('pause', updateButton);
  }
  const homeFilm = films.includes(video);
  if (homeFilm) addFilmControls(video);
  if (video.matches('.case-coin-scan video')) {
    video.addEventListener('playing', () => video.classList.add('walkthrough-started'));
    video.addEventListener('emptied', () => video.classList.remove('walkthrough-started'));
  }
  // Some engines leave the default English track disabled until explicitly selected.
  const captions = video.querySelector('track[default]')?.track;
  if (captions) {
    const enableCaptions = () => { captions.mode = 'showing'; };
    if (video.readyState >= 1) enableCaptions();
    else video.addEventListener('loadedmetadata', enableCaptions, { once: true });
  }
  const mediaError = video.nextElementSibling;
  const cuts = video.querySelectorAll('source');
  function matchFilm() {
    video.poster = mobile.matches ? (video.dataset.mobilePoster || '/assets/Portal-Mobile-Poster.webp') : desktopPoster;
    const primary = mobile.matches ? 0 : 1;
    const links = mediaError.querySelectorAll('a');
    links[0].href = cuts[primary].src;
    links[1].href = cuts[1-primary].src;
    links[1].textContent = mobile.matches ? 'Try the widescreen version' : 'Try the portrait version';
  }
  matchFilm();
  const showFailure = () => { mediaError.hidden = false; };
  if (video.error || video.networkState === video.NETWORK_NO_SOURCE) showFailure();
  video.addEventListener('error', showFailure);
  video.querySelector('source:last-of-type').addEventListener('error', showFailure);
  video.addEventListener('loadedmetadata', () => { mediaError.hidden = true; });
  // Preserve manual pauses and never restart narration automatically.
  let pausedByUser = false;
  function syncPlayback() {
    // A chapter jump can queue an observation for the previous scroll position.
    const rect = video.getBoundingClientRect();
    const shown = Math.min(innerHeight,rect.bottom) - Math.max(0,rect.top);
    const expanded = document.fullscreenElement?.contains(video);
    const outOfView = document.fullscreenElement ? !expanded : shown < Math.min(rect.height,innerHeight)*.24;
    if (document.hidden || viewer.open || outOfView) pauseFilm(video);
    else if (homeFilm && video.muted && !pausedByUser && !reduced.matches && !saveData()) {
      video.play().catch(() => { /* Native controls remain available. */ });
    }
  }
  video.addEventListener('pause', () => {
    if (!pagePauses.delete(video)) pausedByUser = true;
  });
  video.addEventListener('play', () => {
    pausedByUser = false;
    if (homeFilm && !video.paused) {
      if (document.fullscreenElement && !document.fullscreenElement.contains(video)) pauseFilm(video);
      else isolateFilm(video);
    }
  });
  navigator.connection?.addEventListener?.('change', () => {
    if (homeFilm && saveData() && video.muted) pauseFilm(video);
    else syncPlayback();
  });
  new IntersectionObserver(syncPlayback, { threshold: [0, .12, .24, .5] }).observe(video);
  document.addEventListener('visibilitychange', syncPlayback);
  new MutationObserver(syncPlayback).observe(viewer, { attributes: true, attributeFilter: ['open'] });
  reduced.addEventListener('change', () => {
    if (homeFilm && reduced.matches) pauseFilm(video);
    else syncPlayback();
  });
  mobile.addEventListener('change', () => {
    const time = video.currentTime;
    const playing = !video.paused;
    const captionMode = captions?.mode;
    matchFilm();
    video.addEventListener('loadedmetadata', () => {
      if (captions) captions.mode = captionMode;
      video.currentTime = time;
      if (playing && !document.hidden && !viewer.open && !films.some(other => other !== video && !other.paused)) video.play().catch(() => {});
    }, { once: true });
    video.load();
  });

  }
  const keys = qs('.keys');
  const hint = document.createElement('span');
  hint.className = 'hint';
  hint.hidden = true;
  hint.setAttribute('aria-hidden', 'true');
  document.body.append(hint);
  const hide = () => { hint.hidden = true; };
  document.querySelectorAll('[data-hint]').forEach(link => {
    link.addEventListener('pointermove', event => {
      if (!mouse.matches || event.pointerType !== 'mouse') return;
      hint.textContent = link.dataset.hint;
      hint.hidden = false;
      hint.style.left = Math.min(event.clientX + 16, innerWidth - hint.offsetWidth - 10) + 'px';
      hint.style.top = Math.min(event.clientY + 16, innerHeight - hint.offsetHeight - 10) + 'px';
    });
    link.addEventListener('pointerleave', hide);
    link.addEventListener('click', hide);
  });
  window.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('keydown', hide);
  if (!keys) return;
  const status = qs('.status');
  let feedback;
  qs('[data-shortcut="C"]').addEventListener('click', async () => {
    const email = qs('.email');
    clearTimeout(feedback);
    try {
      await navigator.clipboard.writeText(email.textContent);
      status.textContent = 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Email selected. Use your device’s Copy command.';
    }
    clearTimeout(feedback);
    status.classList.add('visible');
    feedback = setTimeout(() => {
      status.classList.remove('visible');
      feedback = setTimeout(() => { status.textContent = ''; }, 150);
    }, 3500);
  });
  keys.querySelectorAll('.key').forEach(key => {
    key.addEventListener('pointerenter', e => {
      if (mouse.matches && e.pointerType === 'mouse') key.classList.add('lit');
    });
    key.addEventListener('pointerleave', () => key.classList.remove('lit'));
  });
  const shortcuts = qs('#shortcuts');
  try { shortcuts.checked = localStorage.getItem('portfolio-shortcuts') !== 'off'; } catch {}
  function setShortcuts() {
    for (const key of keys.children) {
      if (shortcuts.checked) key.setAttribute('aria-keyshortcuts', key.dataset.shortcut);
      else key.removeAttribute('aria-keyshortcuts');
    }
  }
  setShortcuts();
  shortcuts.addEventListener('change', () => {
    setShortcuts();
    try { localStorage.setItem('portfolio-shortcuts', shortcuts.checked ? 'on' : 'off'); } catch {}
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing || !/^[mlgrc]$/i.test(e.key)) return;
    if (!shortcuts.checked || viewer.open || header.classList.contains('expanded') ||
        e.target.closest('textarea,select,[contenteditable],input:not([type=checkbox])')) return;
    const bounds = keys.getBoundingClientRect();
    if (bounds.top > innerHeight - 30 || bounds.bottom < 30) return;
    const key = keys.querySelector('[data-shortcut="' + e.key.toUpperCase() + '"]');
    e.preventDefault();
    key.classList.add('pressed');
    clearTimeout(key.release);
    key.release = setTimeout(() => key.classList.remove('pressed'), 145);
    key.focus({ preventScroll: true });
    key.click();
  });

  if (window.gsap && !location.hash && scrollY === 0 && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      let returning = false;
      try {
        returning = sessionStorage.getItem('seen-hero') === 'yes';
        sessionStorage.setItem('seen-hero','yes');
      } catch {}
      const timeline = gsap.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}});
      timeline.from('.portrait', {opacity:.18, duration:1.1,clearProps:'opacity'},0)
        .from('.intro h1 i', {yPercent:38,opacity:.08,duration:.8,stagger:.033},0)
        .from('nav, .intro p, .cue',{y:10,opacity:.15,duration:.52,stagger:.065},.63)
        .timeScale(returning ? 2.5 : 1);
    });
  }
})();

(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hero = document.querySelector('.hero');
  const strip = document.querySelector('.disciplines');
  if (strip) {
    const list = strip.querySelector('.discipline-list');
    const toggle = strip.querySelector('button');
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    list.after(copy);
    toggle.hidden = false;
    strip.style.setProperty('--loop-time', list.children.length * 7 + 's');
    strip.classList.add('ready');
    function alignPausedLabel() {
      const loop = list.getAnimations()[0];
      if (!loop) return;
      const inset = Math.min(32, strip.clientWidth * .05);
      const range = document.createRange();
      let delta = Infinity;
      for (const label of strip.querySelectorAll('span')) {
        range.selectNodeContents(label);
        const distance = range.getBoundingClientRect().left - inset;
        if (Math.abs(distance) < Math.abs(delta)) delta = distance;
      }
      // Seek both copies to the same point, wrapping across the loop boundary.
      const duration = loop.effect.getTiming().duration;
      const time = loop.currentTime + delta * duration / list.getBoundingClientRect().width;
      for (const row of [list, copy]) {
        row.getAnimations().find(a => a.animationName === 'expertise-loop').currentTime = (time + duration) % duration;
        row.animate([{ translate: delta + 'px' }, { translate: '0px' }], {duration:220, easing:'ease-out'});
      }
    }
    toggle.addEventListener('click', () => {
      const paused = strip.classList.toggle('paused');
      if (paused) alignPausedLabel();
      toggle.setAttribute('aria-label', (paused ? 'Resume' : 'Pause') + ' expertise strip');
    });
  }
  // Both project layouts share the same reading order, including on mobile.
  const projects = document.querySelectorAll('#work, .features .feature');
  if (motion.matches && projects.length && Element.prototype.animate) {
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim();
    const pending = new Map();
    const observer = new IntersectionObserver(entries => {
      for (const {target, intersectionRatio} of entries) {
        if (intersectionRatio < .2) continue;
        observer.unobserve(target);
        pending.get(target)?.forEach(animation => animation.play());
      }
    }, {threshold:.2});

    function showNow(project) {
      observer.unobserve(project);
      pending.get(project)?.forEach(animation => animation.cancel());
      pending.delete(project);
    }
    for (const project of projects) {
      const copy = project.querySelector('.portal-copy, .feature-copy');
      const film = project.querySelector('.film');
      const parts = [copy.querySelector('h3'), ...copy.querySelectorAll('p'), film, copy.querySelector('.text-link')];
      // Hold the first frame until the threshold to avoid a flash on slow scroll.
      const animations = parts.map((part, index) => {
        const transform = part === film ? 'scale(.98)' : 'translateY(32px)';
        const animation = part.animate([{opacity:0, transform}, {opacity:1, transform:'none'}],
          {duration:750, delay:index*80, fill:'backwards', easing});
        animation.pause();
        return animation;
      });
      pending.set(project, animations);
      observer.observe(project);
      const revealOnFocus = event => {
        if (event.target !== project) showNow(project);
      };
      project.addEventListener('focusin', revealOnFocus);
      project.addEventListener('pointerdown', () => showNow(project), {once:true});
      Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        pending.delete(project);
        project.removeEventListener('focusin', revealOnFocus);
      });
    }
    motion.addEventListener('change', () => pending.forEach((_, project) => showNow(project)), {once:true});
  }

  const study = document.querySelector('.case');
  if (study && motion.matches && Element.prototype.animate && !window.matchMedia('print').matches) {
    const easing = getComputedStyle(study).getPropertyValue('--ease').trim();
    const pending = new Map();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        // A very tall section can never reach 20% in a short or zoomed window.
        if (entry.intersectionRatio < .2 && entry.boundingClientRect.height * .2 <= innerHeight) continue;
        observer.unobserve(entry.target);
        pending.get(entry.target)?.forEach(animation => animation.play());
      }
    }, {threshold:[0,.2]});

    function show(group) {
      observer.unobserve(group);
      pending.get(group)?.forEach(animation => animation.cancel());
      pending.delete(group);
    }
    function sequence(group, parts, duration, stagger, rise) {
      const animations = Array.from(parts, (part, index) => {
        const connector = part.classList.contains('signal-link');
        const animation = part.animate([
          {opacity:0, transform:connector ? 'none' : 'translateY(' + rise + 'px)'},
          {opacity:1, transform:'none'}
        ], {duration, delay:index * stagger, easing, fill:'backwards'});
        animation.pause();
        return animation;
      });
      pending.set(group, animations);
      observer.observe(group);
      Promise.allSettled(animations.map(a => a.finished)).then(() => pending.delete(group));
    }
    for (const story of study.querySelectorAll('.story')) sequence(story, story.children, 600, 80, 24);
    const stack = study.querySelector('.stack');
    if (stack) sequence(stack, stack.children, 400, 80, 12);
    const demo = study.querySelector('.demo');
    if (demo) sequence(demo, [demo], 500, 0, 20);
    const heading = study.querySelector('.system h2');
    if (heading) sequence(heading, [heading], 600, 0, 24);
    // Stages are 120ms apart. Connectors appear halfway between adjacent stages.
    const flow = study.querySelector('.signal-flow');
    if (flow) sequence(flow, flow.children, 400, 60, 12);
    const steps = study.querySelector('.system ol');
    if (steps) sequence(steps, steps.children, 420, 100, 16);

    function showTarget(event) {
      for (const group of pending.keys()) if (group.contains(event.target)) show(group);
    }
    function showAll() { pending.forEach((_, group) => show(group)); }
    study.addEventListener('focusin', showTarget);
    study.addEventListener('pointerdown', showTarget, true);
    motion.addEventListener('change', showAll, {once:true});
    window.addEventListener('beforeprint', showAll);
    window.addEventListener('pagehide', showAll, {once:true});
  }

  const animated = document.querySelectorAll('#projects-heading, #expertise, .skill, .profile-paper h2, .journey-copy, #contact h2, #archive h2, .about-top, .next-project');
  const reveal = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (!motion.matches || target.getBoundingClientRect().top < 0 || target.matches(':focus-within')) continue;
      target.animate([{opacity:.75, transform:'translateY(18px)'},{opacity:1,transform:'none'}],
        {duration:510,easing:'cubic-bezier(.22,1,.36,1)'});
    }
  },{threshold:0});
  animated.forEach(el => reveal.observe(el));

  // The title enters only on arrival. Let Back restore the page without replaying.
  const title = document.querySelector('.case-copy');
  if (title && motion.matches && !location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    const duration = innerWidth < 760 ? 320 : 540;
    [...title.children].forEach((part,index) => part.animate([
      {opacity:.05, transform:'translateY(24px)', clipPath:'inset(0 0 18% 0)'},
      {opacity:1, transform:'none',clipPath:'inset(-6%)'}
    ],{delay:duration * (.27 + .16 * index), duration, fill:'backwards', easing:'cubic-bezier(.22,1,.36,1)'}));
  }

  if (hero) {
    const portrait = hero.querySelector('img');
    const intro = hero.querySelector('.intro');
    const name = intro.querySelector('h1');
    // Occlude the lettering along Photo 6's left shoulder and jaw.
    // Source coordinates use a 740 × 493 reference. The photograph stays intact.
    const edge = [[320,0],[306,112],[311,169],[315,198],[325,217],[340,225],[343,232],[362,287],[327,300],[279,326],[262,343],[251,363],[230,459],[235,493]];
    function layerName() {
      if (innerWidth <= innerHeight*1.1 || innerHeight < 536) {
        name.style.clipPath = '';
        return;
      }
      const art = portrait.getBoundingClientRect();
      const box = name.getBoundingClientRect();
      const contour = edge.map(([x,y]) => (art.left-box.left + art.width*x/740).toFixed(1)+'px '+(art.top-box.top + art.height*y/493).toFixed(1)+'px');
      name.style.clipPath = 'polygon(-10% -100%,'+contour.join(',')+',-10% 200%)';
    }
    let scheduled = false;
    function position() {
      scheduled = false;
      if (!motion.matches) return layerName();
      if (scrollY > 2*innerHeight) return;
      const progress = Math.max(0, Math.min(1, scrollY/hero.offsetHeight));
      portrait.style.translate = '0 ' + progress*7 + '%';
      portrait.style.scale = 1 + progress * .055;
      intro.style.translate = '0 ' + progress * -4 + '%';
      layerName();
    }
    function queue() {
      if (scheduled || !motion.matches) return;
      scheduled = true;
      requestAnimationFrame(position);
    }
    addEventListener('scroll', queue, {passive:true});
    addEventListener('resize', position);
    addEventListener('pageshow', position);
    portrait.addEventListener('load',position);
    document.fonts.ready.then(position);
    motion.addEventListener('change', () => {
      if (motion.matches) return position();
      [portrait,intro].forEach(el => el.style.removeProperty('translate'));
      portrait.style.removeProperty('scale');
      layerName();
    });
  }

  const video = document.querySelector('video');
  const chapters = document.querySelectorAll('[data-time]');
  chapters.forEach(button => button.addEventListener('click', () => {
    video.currentTime = Number(button.dataset.time);
    video.scrollIntoView({ block: 'center' });
    video.focus({preventScroll:true});
    video.play().catch(() => {});
  }));
  function markPlayingChapter() {
    const current = !video.paused && !video.ended && [...chapters].filter(b => video.currentTime>=Number(b.dataset.time)).pop();
    chapters.forEach(b => {
      b.classList.toggle('playing', b===current);
      if (b === current) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  }
  if (chapters.length) {
    for (const event of ['timeupdate','play','pause','ended','emptied']) video.addEventListener(event,markPlayingChapter);
  }
  const range = document.querySelector('#epoch');
  if (range) {
    const values = JSON.parse(range.dataset.values);
    const draw = () => {
      const epoch = range.valueAsNumber;
      document.querySelector('#epoch-number').value = epoch;
      document.querySelector('#marker').setAttribute('transform','translate('+(epoch-64)*10+' 0)');
      const [loose,strict] = values[epoch-1].map(x=>x.toFixed(3));
      document.querySelector('#loose').value = loose;
      document.querySelector('#strict').value = strict;
      range.setAttribute('aria-valuetext','Epoch '+epoch+', mAP50 '+loose+', mAP50 to 95 '+strict);
    };
    range.addEventListener('input', draw);
    draw();
  }
  const buttons = document.querySelectorAll('.choice-bar button');
  buttons.forEach((choice,i) => choice.addEventListener('click', () => {
    buttons.forEach(button => {
      button.setAttribute('aria-pressed',String(button===choice));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button!==choice;
    });
    document.querySelector('.exhibit-stage').dataset.active = i;
  }));
})();

(() => {
  const archive = document.getElementById('archive');
  if (!archive) return;

  const filters = archive.querySelector('.archive-filters');
  const count = archive.querySelector('.archive-count');
  const rows = [...archive.querySelectorAll('details')];
  const roles = [...document.querySelectorAll('.role-history details')];
  const floating = document.createElement('img');
  floating.className = 'archive-float';
  floating.alt = '';
  floating.hidden = true;
  document.body.append(floating);

  const canPreview = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let active;
  function dismiss() {
    floating.hidden = true;
    active = null;
  }

  const more = archive.querySelector('.archive-more');
  let expanded = false;
  const limit = 6;
  filters.hidden = false;
  function filterBy(button) {
    dismiss();
    const filter = button.dataset.filter;
    filters.querySelectorAll('button').forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    const matches = rows.filter(row => filter === 'all' || row.dataset.category.split(' ').includes(filter));
    const partial = filter === 'all' && !expanded && matches.length > limit;
    const visible = partial ? matches.slice(0,limit) : matches;
    rows.forEach(row => {
      row.hidden = !visible.includes(row);
      if (row.hidden) row.open = false;
    });
    more.hidden = !partial;
    count.textContent = partial ? visible.length + ' of ' + matches.length + ' projects' :
      matches.length + (matches.length === 1 ? ' project' : ' projects');
  }
  more.addEventListener('click', () => {
    expanded = true;
    filterBy(filters.querySelector('[data-filter="all"]'));
    rows[limit].querySelector('summary').focus({preventScroll:true});
    remember();
  });
  filterBy(filters.querySelector('[data-filter="all"]'));

  // Store selections on this visit only. Fresh links start with the defaults.
  function remember() {
    const portfolio = {
      expanded,
      filter: filters.querySelector('[aria-pressed="true"]').dataset.filter,
      open: rows.flatMap((row,i) => row.open ? [i] : []),
      role: roles.findIndex(role => role.open)
    };
    history.replaceState({...history.state,portfolio},'');
  }
  function restore() {
    const saved = history.state?.portfolio;
    if (!saved) return;
    const filter = [...filters.querySelectorAll('[data-filter]')].find(b => b.dataset.filter === saved.filter);
    expanded = Boolean(saved.expanded);
    if (filter) filterBy(filter);
    rows.forEach((row,i) => { row.open = !row.hidden && saved.open.includes(i); });
    roles.forEach((role,i) => { role.open = i === saved.role; });
  }
  restore();
  // At desktop sizes the sticky About layout can reflow during a cold Back.
  // Keep native restoration for cached documents and changed viewports.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !event.target.closest('a[href^="/projects/"]')) return;
    const returnPoint = {y:scrollY,width:innerWidth,height:innerHeight};
    history.replaceState({...history.state,returnPoint},'');
  });
  window.addEventListener('pageshow', event => {
    const {returnPoint,...rest} = history.state || {};
    if (!returnPoint) return;
    history.replaceState(rest,'');
    if (event.persisted || performance.getEntriesByType('navigation')[0]?.type !== 'back_forward' ||
        returnPoint.width !== innerWidth || returnPoint.height !== innerHeight) return;
    scrollTo({top:returnPoint.y, behavior:'instant'});
  });
  window.addEventListener('popstate',restore);
  window.addEventListener('hashchange',remember);
  for (const item of [...rows,...roles]) item.addEventListener('toggle',remember);
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filterBy(button);
    remember();
  });

  rows.forEach(row => {
    const summary = row.querySelector('summary');
    summary.addEventListener('pointerenter', event => {
      if (row.open || event.pointerType !== 'mouse' || !canPreview.matches) return;
      active = row;
      const image = row.querySelector('img');
      floating.src = image.src;
      floating.width = image.getAttribute('width');
      floating.height = image.getAttribute('height');
    });
    summary.addEventListener('pointermove', event => {
      if (active !== row) return;
      const width = Math.min(innerWidth * .29, 440);
      const height = Math.min(width * floating.getAttribute('height') / floating.getAttribute('width'), innerHeight * .54);
      const x = event.clientX + 32 + width < innerWidth - 12
        ? event.clientX + 32 : event.clientX - width - 32;
      const y = Math.max(12, Math.min(event.clientY - height / 2, innerHeight - height - 12));
      floating.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      floating.hidden = false;
    });
    summary.addEventListener('pointerleave', dismiss);
    summary.addEventListener('click', dismiss);
  });
  floating.addEventListener('error', dismiss);
  canPreview.addEventListener('change', dismiss);
  window.addEventListener('scroll', dismiss, { passive: true });
  window.addEventListener('resize', dismiss);
  window.addEventListener('blur', dismiss);
  document.addEventListener('keydown', dismiss);
})();

(() => {
  const frame = document.querySelector('.role-media');
  if (!frame) return;
  const roles = [...document.querySelectorAll('.role-history details')];
  const figures = roles.map(role => role.querySelector('figure'));
  const inline = matchMedia('(max-width: 759px)');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const summaries = roles.map(role => role.querySelector('summary'));
  figures.forEach((figure, i) => { figure.id = 'leadership-visual-' + i; });

  // Keep just one copy of each visual. Narrow screens show it inside the
  // disclosure so it is always visible alongside the selected description.
  function select(animate) {
    const active = roles.findIndex(role => role.open);
    const changed = figures[active]?.hidden;
    frame.hidden = inline.matches || active === -1;
    figures.forEach((figure, i) => {
      figure.hidden = !inline.matches && i !== active;
      // The visual is a sibling of the list on desktop. Associate the selected
      // disclosure with its details even when the figure is earlier in the DOM.
      if (!inline.matches && i === active) summaries[i].setAttribute('aria-describedby', figure.id);
      else summaries[i].removeAttribute('aria-describedby');
    });
    if (!inline.matches && changed && animate && motion.matches) {
      figures[active].animate([{opacity:.4, transform:'translateY(6px)'}, {opacity:1, transform:'none'}],
        {duration:245, easing:'cubic-bezier(.22,1,.36,1)'});
    }
  }
  function arrange() {
    figures.forEach((figure, i) => {
      (inline.matches ? roles[i] : frame).append(figure);
    });
    select(false);
  }
  roles.forEach((role, i) => {
    role.addEventListener('toggle', () => {
      // Fallback for older browsers without native details grouping.
      if (role.open) roles.forEach(other => { if (other !== role && other.open) other.open = false; });
      select(true);
    });
    summaries[i].addEventListener('click', () => {
      // Collapsing a long entry above this one can push the selection offscreen.
      requestAnimationFrame(() => {
        if (!role.open) return;
        const box = summaries[i].getBoundingClientRect();
        if (box.top < document.querySelector('header').offsetHeight || box.bottom > innerHeight) {
          summaries[i].scrollIntoView({block:'start'});
        }
      });
    });
  });
  inline.addEventListener('change', arrange);
  arrange();
  function openLinkedRole() {
    const selected = roles.find(role => role.id && location.hash === '#' + role.id);
    if (!selected) return;
    // Resolve both disclosure heights before aligning a direct link.
    const list = selected.parentElement;
    list.classList.add('aligning-role');
    selected.open = true;
    select(false);
    selected.scrollIntoView({block:'start', behavior:'instant'});
    list.classList.remove('aligning-role');
  }
  addEventListener('hashchange', openLinkedRole);
  if (!history.state?.portfolio) openLinkedRole();
})();

(() => {
  const journey = document.querySelector('.about-journey');
  if (!journey || !('IntersectionObserver' in window)) return;

  const photos = [...journey.querySelectorAll('.journey-photo')];
  const chapters = [...journey.querySelectorAll('.journey-copy')];
  const desktop = matchMedia('(min-width: 960px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  let observer, frame;

  function showNearest() {
    const center = window.innerHeight / 2;
    frame = 0;
    const rects = chapters.map(chapter => chapter.getBoundingClientRect());
    const distances = rects.map(({top,bottom}) => Math.max(0,top-center,center-bottom));
    const active = distances.indexOf(Math.min(...distances));
    photos.forEach((photo, index) => {
      const {top,height} = rects[index];
      const offset = Math.max(-1, Math.min(1, 2 * (center - top) / height - 1));
      photo.classList.toggle('is-current', index === active);
      photo.style.setProperty('--drift', (offset * 2.8).toFixed(2) + '%');
    });
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(showNearest);
  }

  function updateLayout() {
    observer?.disconnect();
    window.removeEventListener('scroll', queue);
    cancelAnimationFrame(frame);
    frame = 0;
    journey.classList.toggle('is-sticky', desktop.matches);
    if (!desktop.matches) return;
    showNearest();
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return window.removeEventListener('scroll', queue);
      queue();
      window.addEventListener('scroll', queue, { passive:true });
    });
    observer.observe(journey);
  }

  desktop.addEventListener('change', updateLayout);
  window.addEventListener('resize', () => { if (desktop.matches) updateLayout(); });
  updateLayout();
})();

(() => {
  const demo = document.querySelector('.demo:not(.exhibit):not(.training)');
  if (!demo) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const sequence = demo.querySelector('.chapter-sequence');
  const frames = [...demo.querySelectorAll('.chapter-frame')];
  const chapters = [...demo.querySelectorAll('[data-time]')];
  const choices = [...demo.querySelectorAll('.choice-bar button')];
  const slider = demo.querySelector('#epoch');
  const live = demo.querySelector('[aria-live="polite"]');
  const surface = demo.querySelector('.exhibit-stage, .plot, .chapter-sequence');
  let inRange = false;
  let frame = 0;
  let selected = -1;
  let manual = false;
  let updating = false;

  // Leave the original player, focus, and playback time untouched during scrolling.
  function preview(index) {
    if (index === selected) return;
    selected = index;
    chapters.forEach((chapter,i) => {
      chapter.classList.toggle('in-view', i === index);
      frames[i].classList.toggle('in-view', i === index);
    });
  }
  function update() {
    frame = 0;
    if (!motion.matches || manual || !inRange) return;
    if (sequence) {
      const focused = document.activeElement.matches(':focus-visible')
        ? Math.max(chapters.indexOf(document.activeElement), frames.indexOf(document.activeElement)) : -1;
      const nearest = chapters.findIndex(el => el.getBoundingClientRect().bottom >= innerHeight / 2);
      preview(focused >= 0 ? focused : nearest < 0 ? chapters.length - 1 : nearest);
      return;
    }
    const box = surface.getBoundingClientRect();
    const center = box.top + box.height / 2;
    const distance = Math.max(innerHeight * .55, box.height * .8);
    const progress = Math.max(0, Math.min(1, .5 + (innerHeight / 2 - center) / distance));
    // Reuse the same rendering paths as manual selection and keyboard input.
    updating = true;
    if (slider) {
      const epoch = 1 + Math.round(progress * (slider.max - 1));
      if (slider.valueAsNumber !== epoch) {
        slider.valueAsNumber = epoch;
        slider.dispatchEvent(new Event('input'));
      }
    } else {
      const next = choices[Math.round(progress * (choices.length - 1))];
      if (next.getAttribute('aria-pressed') !== 'true') next.click();
    }
    updating = false;
  }

  function requestUpdate() {
    if (!frame && inRange && motion.matches && !manual) frame = requestAnimationFrame(update);
  }
  // Once someone inspects a state, keep it through scrolling and viewport changes.
  function takeControl() {
    if (updating || sequence) return;
    manual = true;
    live?.setAttribute('aria-live','polite');
  }
  for (const control of slider ? [slider] : choices) {
    control.addEventListener('focus', takeControl);
    control.addEventListener(slider ? 'input' : 'click', takeControl, true);
  }
  if (sequence) {
    sequence.addEventListener('focusin', event => {
      const index = frames.indexOf(event.target);
      if (motion.matches && index >= 0) preview(index);
      else requestUpdate();
    });
    sequence.addEventListener('focusout', requestUpdate);
    const viewer = document.getElementById('portal-image');
    if (viewer.showModal) {
      const pane = viewer.querySelector('.image-pane');
      const zoom = viewer.querySelector('.image-scale');
      const heading = viewer.querySelector('h3');
      let opener;
      function setScale(enlarged) {
        pane.classList.toggle('enlarged', enlarged);
        zoom.textContent = enlarged ? 'Fit image' : 'Zoom in';
        pane.scrollTo(0,0);
      }
      function syncImage() {
        const index = history.state?.portalFrame;
        if (!Number.isInteger(index) || !frames[index]) {
          if (viewer.open) viewer.close();
          return;
        }
        opener = frames[index];
        const image = new Image();
        image.src = opener.href;
        image.alt = chapters[index].querySelector('span:last-of-type').textContent;
        heading.textContent = chapters[index].querySelector('strong').textContent;
        pane.replaceChildren(image);
        setScale(false);
        if (!viewer.open) viewer.showModal();
      }
      frames.forEach((link,index) => {
        link.setAttribute('aria-haspopup','dialog');
        link.addEventListener('click', event => {
          if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          event.preventDefault();
          history.pushState({...history.state,portalFrame:index},'');
          syncImage();
        });
      });
      // Back, Close and Escape all return to the same entry and scroll position.
      window.addEventListener('popstate',syncImage);
      viewer.querySelector('.image-close').addEventListener('click', () => history.back());
      viewer.addEventListener('cancel', event => {
        event.preventDefault();
        history.back();
      });
      viewer.addEventListener('close', () => {
        if (viewer.open) return;
        // Keep the screenshot visible through the native dialog exit transition.
        Promise.allSettled(viewer.getAnimations().map(animation => animation.finished)).then(() => {
          if (!viewer.open) pane.replaceChildren();
        });
        opener?.focus({preventScroll:true});
      });
      syncImage();
      zoom.addEventListener('click', () => {
        setScale(!pane.classList.contains('enlarged'));
        pane.focus({preventScroll:true});
      });
      pane.addEventListener('click', event => {
        if (event.target.tagName !== 'IMG') return;
        setScale(!pane.classList.contains('enlarged'));
      });
    }
  }
  function configure() {
    sequence?.classList.toggle('is-guided', motion.matches);
    if (sequence) preview(motion.matches ? 0 : -1);
    live?.setAttribute('aria-live', motion.matches && !manual ? 'off' : 'polite');
    requestUpdate();
  }
  configure();
  motion.addEventListener('change', configure);
  new IntersectionObserver(([entry]) => {
    inRange = entry.isIntersecting;
    requestUpdate();
  }, {rootMargin: '120px 0px'}).observe(demo);
  addEventListener('scroll', requestUpdate, {passive:true});
  addEventListener('resize', requestUpdate);
})();


// Tie the palette to position so reversing direction never queues a transition.
(() => {
  const archive = document.querySelector('#archive');
  const contact = document.querySelector('#contact');
  const page = document.body;
  if (!archive || !contact) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let pending = false, last = -1;
  function progress(section) {
    const rect = section.getBoundingClientRect();
    // Short contact sections can reach the end of the document before the top.
    const distance = Math.min(innerHeight * .68, rect.height * .92);
    const t = Math.min(1, Math.max(0, (innerHeight - rect.top) / distance));
    return t*t*(3-2*t);
  }
  function paint() {
    pending = false;
    if (!motion.matches) {
      page.classList.remove('flow','shift');
      last = -1;
      return;
    }
    const step = Math.round(255 * progress(archive) * (1 - progress(contact)));
    if (step === last) return;
    last = step;
    const t = step / 255;
    const rgb = [8+235*t,8+233*t,10+224*t].map(Math.round);
    // Change ink polarity at the black/white contrast crossover.
    const light = t >= .465;
    const shifting = t > .20 && t < .83;
    const ink = light ? (shifting ? '#000' : '#08080a') : (shifting ? '#fff' : '#f3f1ea');
    page.style.setProperty('--canvas','rgb('+rgb.join(' ')+')');
    page.style.setProperty('--ink',ink);
    page.style.setProperty('--secondary',shifting ? ink : light ? '#514f49' : '#c8c6be');
    page.classList.toggle('shift',shifting);
    page.classList.add('flow');
  }
  function schedule() {
    if (!pending) requestAnimationFrame(paint);
    pending = true;
  }
  for (const event of ['scroll','resize','pageshow']) window.addEventListener(event,schedule,{passive:true});
  motion.addEventListener('change',paint);
  new ResizeObserver(schedule).observe(page);
  paint();
})();
