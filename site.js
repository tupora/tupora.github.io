// Adds the Copy buttons, and lets the keyboard reach what scrolls.
//   A pre with a command or a file gets a button beside it. A pre with class="output", or in a wired drawing, gets none.
//   data-copy="#config .figure pre" on any element adds a button to its end. It copies the first match on screen,
//   so it can name a file that is on the page once for each arrangement. data-copy-label sets its text.
//   data-name names a pre or a .table-scroll for screen readers when it scrolls.

// Each line can be a code element of its own.
const textOf = pre => {
  const lines = [...pre.querySelectorAll('code')].map(code => code.textContent);
  return lines.length ? lines.join('\n') : pre.textContent;
};

// find returns the pre to copy at the moment of the click.
const copyButton = (find, label = 'Copy') => {
  const button = document.createElement('button');
  let timer;
  button.type = 'button';
  button.className = 'copy press';
  button.textContent = label;
  button.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    const pre = find();
    try {
      await navigator.clipboard.writeText(textOf(pre));
      button.textContent = 'Copied';
      button.classList.add('copied');
    } catch {
      getSelection().selectAllChildren(pre);
      button.textContent = 'Selected';
    }
    clearTimeout(timer);
    const notice = getComputedStyle(button).getPropertyValue('--motion-notice');
    timer = setTimeout(() => {
      button.textContent = label;
      button.classList.remove('copied');
    }, parseFloat(notice) * (notice.trim().endsWith('ms') ? 1 : 1000));
  });
  return button;
};

// A block that scrolls can be reached with the keyboard. One that fits is not a stop.
for (const block of document.querySelectorAll('pre:not(.figure pre), .table-scroll')) {
  const name = block.dataset.name ?? (block.matches('.table-scroll') ? 'Table' : block.matches('.output') ? 'Output' : 'Code');
  const watch = new ResizeObserver(() => {
    const scrolls = block.scrollWidth > block.clientWidth || block.scrollHeight > block.clientHeight;
    for (const [attribute, value] of [['tabindex', '0'], ['role', 'region'], ['aria-label', name]]) {
      if (scrolls && getComputedStyle(block).overflowX !== 'visible') block.setAttribute(attribute, value);
      else block.removeAttribute(attribute);
    }
  });
  watch.observe(block);
  for (const child of block.children) watch.observe(child); // a table can grow inside a block that keeps its size
}

for (const pre of document.querySelectorAll('pre:not(.figure pre, .output)')) {
  const box = document.createElement('div');
  box.className = 'code';
  pre.replaceWith(box);
  box.append(pre, copyButton(() => pre));
}

for (const place of document.querySelectorAll('[data-copy]')) {
  const files = [...document.querySelectorAll(place.dataset.copy)];
  const find = () => files.find(file => file.getClientRects().length) ?? files[0];
  if (files.length) place.append(copyButton(find, place.dataset.copyLabel));
}
