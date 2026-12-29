// Plays every [data-scene] step by step. Needs motion.css, which holds all the times.
//
//   On the scene
//   data-scene="Name"     names the scene for its controls
//   data-play="manual"    waits for the Play button. With "once", or nothing, it plays one time when it comes into view.
//   data-rest="drawing"   opens and ends on the complete drawing, without .live.
//                         Without it a scene opens on its first step, or on its last if it does not play by itself,
//                         and stays on the last step at the end.
//   data-motion="reduce"  shows the reduced version whatever the system setting is
//
//   On any part of the drawing
//   data-on="2 3"         the part is active during steps 2 and 3
//   data-wait="arrive"    it waits for --motion-arrive, so it changes as a packet arrives.
//                         "stagger arrive" adds two tokens. A number is in milliseconds.
//   data-leave="state"    how long it waits in the step after its last, for a part that leaves with a packet
//   data-path="x,y x,y"   it travels along these points during its step.
//                         100% is the part's own height, for a track that grows with its text.
//   data-for="1700"       it travels for 1700 ms, for a path much longer than the others
//
//   On a step in .stages, or on a scene without a list
//   data-time="6000"      the step lasts 6000 ms, for text that takes longer to read
//
// A scene draws in its .figure. It can hold one .figure for each screen size, each with its own .stages. Only the one
// on screen has any state. An item without a <b> title is not a step.
// With data-rest="drawing" the stops are part of the drawing, so a run waits, with its last step finished, while the
// name of its next stop is below the window.
// The buttons go in the .controls of the scene, which is empty in the page and keeps their space.
//
// Work stops while a scene is paused, off screen or in a background tab.
// element.scene offers play(), pause(), replay(), go(step) and reset().
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const root of document.querySelectorAll('[data-scene]')) {
  const drawing = root.dataset.rest === 'drawing';
  const steps = el => [...el.querySelectorAll('.stages li')].filter(item => item.querySelector('b'));
  const views = [...root.querySelectorAll('.figure')].map(figure => {
    const items = steps(figure);
    const parts = [...figure.querySelectorAll('[data-on]')].map(el => ({ el, on: el.dataset.on.split(' ').map(Number) }));
    return { figure, items, parts, last: items.length || Math.max(...parts.flatMap(part => part.on)), inView: false, onScreen: false };
  });
  const toggle = document.createElement('button');
  const again = document.createElement('button');
  const shown = () => views.find(({ figure }) => figure.getClientRects().length) ?? view;
  // rest: showing a step or the complete drawing, not advancing. play: advancing. pause: frozen part-way through a step.
  // Step 0 is the start, before anything has happened, or the complete drawing if .live is off.
  let view = views[0], step = 0, mode = 'rest', started = false, clock = null, moves = [];
  view = shown();
  const below = new Set(); // steps whose name is below the bottom of the window
  let waiting = 0; // the step that a run continues with, once the name of that stop is in the window

  const reduced = () => {
    const set = root.closest('[data-motion]')?.dataset.motion;
    return set ? set === 'reduce' : systemMotion.matches;
  };
  const token = name => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
  };
  const time = text => text.split(' ').reduce((sum, part) => sum + (isNaN(part) ? token(`--motion-${part}`) : Number(part)), 0);
  const animations = () => view.figure.getAnimations({ subtree: true });

  // Freezes or resumes everything in progress, including the clock that ends the step.
  // A chosen step always finishes, and a run goes on while any of the drawing is on screen. Frozen half-way, it would
  // leave the text beside it faded.
  const sync = () => {
    const run = mode !== 'pause' && !document.hidden && (mode === 'rest' || view.onScreen);
    for (const animation of animations()) {
      if (run && animation.playState === 'paused') animation.play();
      if (!run && animation.playState === 'running') {
        animation.pause();
        animation.currentTime = animation.currentTime; // the pause holds at once, not from the next frame
      }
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
  // Ends everything in progress. The parts that match skip are left to finish by themselves.
  const settle = skip => {
    clear();
    for (const animation of animations()) if (!skip || !animation.effect.target.matches(skip)) animation.finish();
  };

  const travel = (el, wait) => {
    const size = parseFloat(getComputedStyle(el).height);
    const length = value => value.endsWith('%') ? parseFloat(value) / 100 * size : Number(value);
    const points = el.dataset.path.split(' ').map(point => point.split(',').map(length));
    const at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const frames = points.map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px)`, offset: at[i] / at.at(-1) }));
    const timing = { duration: Number(el.dataset.for) || token('--motion-travel'), delay: wait, easing: getComputedStyle(root).getPropertyValue('--ease-travel').trim() };
    const fade = Math.min(.15, 24 / at.at(-1)); // at most 24 units, so on a long path it is seen to leave and to arrive
    moves.push(el.animate(frames, timing), el.animate({ opacity: [0, 1, 1, 0], offset: [0, fade, 1 - fade, 1] }, timing));
  };

  // Shows one step, or with live set to false the complete drawing.
  const show = (next, live = true) => {
    clear();
    for (const animation of animations()) if (animation.playState === 'paused') animation.play();
    // Every time is read before anything changes. Reading one starts the transitions that are due, with the delays set so far.
    const still = reduced(), arrive = token('--motion-arrive');
    const plan = view.parts.map(({ el, on }) => {
      const wait = still ? 0 : time(el.dataset.wait ?? '0');
      const leave = still ? 0 : el.dataset.leave ? time(el.dataset.leave) : Math.min(wait, arrive);
      return { el, on, wait, leave };
    });
    step = next;
    waiting = 0;
    root.classList.remove('waiting');
    root.classList.toggle('live', live);
    view.items.forEach((item, i) => {
      const button = item.querySelector('button');
      if (i + 1 === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    for (const { el, on, wait, leave } of plan) {
      if (el.dataset.path) continue;
      const starts = step === on[0], ended = step === on.at(-1) + 1;
      el.style.transitionDelay = `${starts ? wait : ended ? leave : 0}ms`;
      el.classList.toggle('on', on.includes(step));
    }
    for (const { el, on, wait } of plan) if (el.dataset.path && on.includes(step) && !still) travel(el, wait);
  };
  // The end of a run.
  const complete = () => {
    setMode('rest');
    if (drawing) show(0, false);
  };

  const go = next => {
    if (drawing) {
      // A tall drawing is not played unseen. The run continues when the name has been scrolled into the window.
      if (mode === 'play' && below.has(view.items[next - 1])) {
        if (next === 1) show(0, false);
        else if (step !== next - 1) show(next - 1);
        else clear();
        root.classList.toggle('waiting', next > 1); // the drawing is at full strength while it waits
        waiting = next;
        return;
      }
      // A step always starts from the finished step before it, so nothing it explains is there too early or too late.
      // Only the strength of text and wires still fades, because a jump there would look like a flash.
      if (next !== step + 1) show(next - 1);
      settle('.line:not([data-wait]), .wire, .late:not([data-wait]), [data-leave="0"]');
    }
    show(next);
    if (mode === 'play') {
      const length = (view.items[step - 1] ?? root).dataset.time;
      clock = view.figure.animate(null, { duration: Number(length) || token('--motion-step') });
      clock.onfinish = () => {
        if (step < view.last) go(step + 1);
        else complete();
      };
    }
    sync();
  };

  // A run that the visitor asks for. The controls are below the drawing, so its first stop can be above the window.
  // The page then scrolls up to it, and the run starts when the page has arrived.
  // A stop is above when it is higher than its own scroll margin.
  const above = at => {
    const item = drawing && view.items[at - 1];
    return Boolean(item) && item.getBoundingClientRect().top < parseFloat(getComputedStyle(item).scrollMarginTop) - 1;
  };
  const begin = at => {
    started = true;
    setMode('play');
    if (!drawing && at === 1) {
      show(0);
      settle();
    }
    if (!above(at)) return go(at);
    view.items[at - 1].scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    show(0, false);
    waiting = at;
    clock = view.figure.animate(null, { duration: token('--motion-travel') });
    clock.onfinish = () => go(at);
    sync();
  };
  // Here and below, swap() first makes sure that the arrangement on screen is the one that plays.
  const replay = () => {
    swap();
    begin(1);
  };
  const play = () => {
    swap();
    const at = waiting || step || 1;
    if (mode === 'pause' && clock && !above(at)) {
      setMode('play');
      sync();
    } else {
      begin(mode !== 'pause' && at === view.last ? 1 : at);
    }
  };
  const pause = () => {
    if (mode !== 'play') return;
    setMode('pause');
    sync();
  };
  const pick = next => {
    swap();
    started = true;
    setMode('rest');
    go(next);
  };

  // Autoplay starts once 40% of the drawing is in view.
  const waits = () => root.dataset.play === 'manual' || reduced();
  const start = () => {
    swap();
    if (started || !view.inView || waits()) return;
    if (!drawing) return begin(1);
    // If the whole drawing fits in the window, wait for its last stop, so the run is not broken off part-way.
    // The parts fade back from the complete drawing, instead of jumping to an empty start.
    const end = view.items.at(-1)?.querySelector('b').getBoundingClientRect().top;
    if (end > innerHeight && view.figure.getBoundingClientRect().height <= innerHeight) return;
    started = true;
    setMode('play');
    go(1);
  };
  const reset = () => {
    started = false;
    setMode('rest');
    if (drawing) show(0, false);
    else show(waits() ? view.last : 1);
    settle();
    start();
  };
  // Another arrangement is on screen. A run carries on from the start of its step, a frozen step is shown finished.
  const swap = () => {
    const next = shown();
    if (next === view) return;
    const at = step, following = waiting || step, live = root.classList.contains('live');
    show(0, false);
    settle();
    view = next;
    if (mode === 'play') return go(following);
    setMode('rest');
    show(at, live && at > 0);
    settle();
  };

  for (const { items } of views) items.forEach((item, i) => {
    const title = item.querySelector('b');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title.textContent;
    button.addEventListener('click', () => pick(i + 1));
    title.replaceChildren(button); // the button goes inside the title, which keeps its place and style
  });
  toggle.addEventListener('click', () => { if (mode === 'play') pause(); else play(); });
  again.addEventListener('click', replay);
  again.textContent = 'Replay';
  for (const button of [toggle, again]) {
    button.type = 'button';
    button.className = 'press';
  }
  const controls = root.querySelector('.controls');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', `${root.dataset.scene || 'Animation'} controls`);
  controls.prepend(toggle, again);

  root.scene = { play, pause, replay, go: pick, reset };
  reset();
  systemMotion.addEventListener('change', reset);
  document.addEventListener('visibilitychange', sync);
  addEventListener('resize', swap);
  const watch = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, intersectionRect, boundingClientRect, rootBounds } of entries) {
      const seen = views.find(({ figure }) => figure === target);
      // A list much taller than the window can never show 40% of itself, so most of a window is also enough.
      const enough = Math.min(.4 * boundingClientRect.height, .75 * (rootBounds?.height ?? innerHeight));
      seen.inView = boundingClientRect.height > 0 && intersectionRect.height >= enough - 1;
      seen.onScreen = isIntersecting;
    }
    start();
    sync();
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  for (const { figure } of views) watch.observe(figure);
  if (!drawing) continue;

  // The margin counts everything above the window as seen. A jump past a name, such as the End key, is then noticed too.
  const titles = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      const item = target.closest('li');
      if (isIntersecting || boundingClientRect.top <= 0) below.delete(item);
      else below.add(item);
    }
    start();
    if (mode !== 'play') return;
    const at = waiting || step, hidden = below.has(view.items[at - 1]);
    if (waiting ? !hidden && !clock : hidden) go(at);
  }, { rootMargin: '100000px 0px 0px 0px' });
  for (const { items } of views) items.forEach(item => titles.observe(item.querySelector('b')));
}
