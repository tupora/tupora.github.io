// Plays every [data-scene] step by step. Needs motion.css, which holds all the times.
//
//   On the scene
//   data-scene="Name"     names the scene for its controls
//   data-play="loop"      loop (default), once, or manual, which waits for the Play button
//   data-motion="reduce"  shows the reduced version whatever the system setting is
//
//   On any part of the drawing
//   data-on="2 3"         the part is active during steps 2 and 3
//   data-wait="arrive"    it waits for --motion-arrive, so it changes as a packet arrives.
//                         "stagger arrive" adds two tokens. A number is in milliseconds.
//   data-path="x,y x,y"   it travels along these points during its step
//
//   On a step in .stages, or on a scene without a list
//   data-time="6000"      the step lasts 6000 ms, for text that takes longer to read
//
// Work stops while a scene is paused, off screen or in a background tab.
// element.scene offers play(), pause(), replay(), go(step) and reset().
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const root of document.querySelectorAll('[data-scene]')) {
  const figure = root.querySelector('.figure') ?? root.querySelector('svg');
  const items = [...root.querySelectorAll('.stages li')];
  const parts = [...figure.querySelectorAll('[data-on]')].map(el => ({ el, on: el.dataset.on.split(' ').map(Number) }));
  const last = items.length || Math.max(...parts.flatMap(part => part.on));
  const toggle = document.createElement('button');
  const again = document.createElement('button');
  // rest: showing a step, not advancing. play: advancing. pause: frozen part-way through a step.
  let step = 0, mode = 'rest', visible = false, started = false, clock = null, moves = [];

  const reduced = () => {
    const set = root.closest('[data-motion]')?.dataset.motion;
    return set ? set === 'reduce' : systemMotion.matches;
  };
  const token = name => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
  };
  const delay = el => (el.dataset.wait ?? '0').split(' ').reduce((sum, part) => sum + (isNaN(part) ? token(`--motion-${part}`) : Number(part)), 0);
  // The step list is left out: a step can be selected while the drawing is off screen.
  const animations = () => figure.getAnimations({ subtree: true });

  // Freezes or resumes everything in progress, including the clock that ends the step.
  const sync = () => {
    const run = mode !== 'pause' && visible && !document.hidden;
    for (const animation of animations()) {
      if (run && animation.playState === 'paused') animation.play();
      if (!run && animation.playState === 'running') animation.pause();
    }
  };
  const setMode = value => {
    mode = value;
    toggle.textContent = mode === 'play' ? 'Pause animation' : 'Play animation';
  };
  const clear = () => {
    clock?.cancel();
    clock = null;
    moves.forEach(move => move.cancel());
    moves = [];
  };
  const settle = () => {
    clear();
    animations().forEach(animation => animation.finish());
  };

  const travel = (el, wait) => {
    const points = el.dataset.path.split(' ').map(point => point.split(',').map(Number));
    const at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const frames = points.map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px)`, offset: at[i] / at.at(-1) }));
    const timing = { duration: token('--motion-travel'), delay: wait, easing: getComputedStyle(root).getPropertyValue('--ease-travel').trim() };
    moves.push(el.animate(frames, timing), el.animate({ opacity: [0, 1, 1, 0], offset: [0, .15, .85, 1] }, timing));
  };

  // Shows one step. Step 0 is the empty start, before anything has happened.
  const show = next => {
    clear();
    for (const animation of animations()) if (animation.playState === 'paused') animation.play();
    step = next;
    root.classList.add('live');
    items.forEach((item, i) => {
      item.classList.toggle('now', i + 1 === step);
      const button = item.querySelector('button');
      if (i + 1 === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    const still = reduced(), arrive = token('--motion-arrive');
    for (const { el, on } of parts) {
      const active = on.includes(step);
      const wait = still ? 0 : delay(el);
      if (el.dataset.path) {
        if (active && !still) travel(el, wait);
        continue;
      }
      const starts = step === on[0], ended = step === on.at(-1) + 1;
      el.style.transitionDelay = `${starts ? wait : ended ? Math.min(wait, arrive) : 0}ms`;
      el.classList.toggle('on', active);
    }
  };

  const go = next => {
    show(next);
    if (mode === 'play') {
      const time = (items[step - 1] ?? root).dataset.time;
      clock = figure.animate(null, { duration: Number(time) || token('--motion-step') });
      clock.onfinish = () => {
        if (step < last) go(step + 1);
        else if ((root.dataset.play || 'loop') === 'loop') go(1);
        else setMode('rest');
      };
    }
    sync();
  };

  const replay = () => {
    started = true;
    setMode('play');
    show(0);
    settle();
    go(1);
  };
  const play = () => {
    if (mode === 'pause' && clock) {
      setMode('play');
      sync();
    } else if (!started || step === last) {
      replay();
    } else {
      started = true;
      setMode('play');
      go(step);
    }
  };
  const pause = () => {
    if (mode !== 'play') return;
    setMode('pause');
    sync();
  };
  const pick = next => {
    started = true;
    setMode('rest');
    go(next);
  };

  // Autoplay starts at step 1. Reduced and manual scenes open on the last step, with the result in place.
  const reset = () => {
    const auto = root.dataset.play !== 'manual' && !reduced();
    started = false;
    setMode(auto ? 'play' : 'rest');
    show(auto ? 1 : last);
    settle();
    if (auto && visible) replay();
  };

  items.forEach((item, i) => {
    const title = item.querySelector('b');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title.textContent;
    button.addEventListener('click', () => pick(i + 1));
    title.replaceWith(button);
  });
  toggle.addEventListener('click', () => { if (mode === 'play') pause(); else play(); });
  again.addEventListener('click', replay);
  again.textContent = 'Replay';
  for (const button of [toggle, again]) {
    button.type = 'button';
    button.className = 'play press';
  }
  const controls = document.createElement('div');
  controls.className = 'controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', `${root.dataset.scene || 'Animation'} controls`);
  controls.append(toggle, again);
  figure.after(controls);

  root.scene = { play, pause, replay, go: pick, reset };
  reset();
  systemMotion.addEventListener('change', reset);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(entries => {
    visible = entries.at(-1).intersectionRatio >= .4;
    if (visible && mode === 'play' && !started) replay();
    else sync();
  }, { threshold: .4 }).observe(figure);
}
