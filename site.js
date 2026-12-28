// Adds a Copy button to every command or config block, except output.
for (const pre of document.querySelectorAll('pre')) {
  // A block that scrolls can be reached with the keyboard. One that fits is not a stop.
  new ResizeObserver(() => {
    const scrolls = pre.scrollWidth > pre.clientWidth || pre.scrollHeight > pre.clientHeight;
    for (const [name, value] of [['tabindex', '0'], ['role', 'region'], ['aria-label', pre.classList.contains('output') ? 'Output' : 'Code']]) {
      if (scrolls) pre.setAttribute(name, value);
      else pre.removeAttribute(name);
    }
  }).observe(pre);
  if (pre.classList.contains('output')) continue;

  const box = document.createElement('div');
  box.className = 'code';
  pre.replaceWith(box);
  const button = document.createElement('button');
  let timer;
  button.type = 'button';
  button.className = 'press';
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
    clearTimeout(timer);
    const notice = getComputedStyle(button).getPropertyValue('--motion-notice');
    timer = setTimeout(() => { button.textContent = 'Copy'; }, parseFloat(notice) * (notice.trim().endsWith('ms') ? 1 : 1000));
  });
  box.append(button, pre);
}
