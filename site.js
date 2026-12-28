// Adds a Copy button to every command or config block.
for (const pre of document.querySelectorAll('pre')) {
  pre.tabIndex = 0;
  if (pre.classList.contains('output')) continue;
  const box = document.createElement('div');
  box.className = 'code';
  pre.replaceWith(box);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  button.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(pre);
      button.textContent = 'Selected';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  });
  box.append(button, pre);
}

// Plays each architecture diagram step by step.
//   data-on="2 3"         the element is active during steps 2 and 3
//   data-wait="900"       it changes 900 ms into the step, when a packet arrives
//   data-path="x,y x,y"   a packet travels along these points during its step
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
for (const box of document.querySelectorAll('.arch')) {
  const items = [...box.querySelectorAll('.stages li')];
  const parts = [...box.querySelectorAll('svg [data-on]')].map(el => ({ el, on: el.dataset.on.split(' ').map(Number) }));
  const play = document.createElement('button');
  let step = 0, playing = !reduced.matches, visible = false, timer, moves = [];

  const show = next => {
    step = next;
    moves.forEach(move => move.cancel());
    moves = [];
    items.forEach((item, i) => {
      item.classList.toggle('now', i + 1 === step);
      item.querySelector('button').ariaCurrent = i + 1 === step ? 'step' : null;
    });
    for (const { el, on } of parts) {
      const wait = reduced.matches ? 0 : Number(el.dataset.wait || 0);
      if (el.dataset.path) {
        if (!on.includes(step) || reduced.matches) continue;
        const points = el.dataset.path.split(' ').map(p => p.split(',').map(Number));
        const at = [0];
        for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
        const frames = points.map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px)`, offset: at[i] / at.at(-1) }));
        const timing = { duration: 1000, delay: wait, easing: 'ease-in-out' };
        moves.push(el.animate(frames, timing), el.animate({ opacity: [0, 1, 1, 0], offset: [0, .15, .85, 1] }, timing));
      } else {
        const starts = step === on[0], ended = step === on.at(-1) + 1;
        el.style.transitionDelay = `${starts ? wait : ended ? Math.min(wait, 900) : 0}ms`;
        el.classList.toggle('on', on.includes(step));
      }
    }
  };
  const tick = () => {
    clearTimeout(timer);
    if (playing && visible) timer = setTimeout(() => { show(step % items.length + 1); tick(); }, 4200);
  };
  const setPlaying = value => {
    playing = value;
    play.textContent = playing ? 'Pause animation' : 'Play animation';
    tick();
  };

  items.forEach((item, i) => {
    const title = item.querySelector('b');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title.textContent;
    button.addEventListener('click', () => { setPlaying(false); show(i + 1); });
    title.replaceWith(button);
  });
  play.type = 'button';
  play.className = 'play';
  play.addEventListener('click', () => setPlaying(!playing));
  box.querySelector('svg').after(play);
  box.classList.add('live');
  show(1);
  setPlaying(playing);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !visible) show(step);
    visible = entry.isIntersecting;
    tick();
  }, { threshold: .3 }).observe(box.querySelector('svg'));
}
