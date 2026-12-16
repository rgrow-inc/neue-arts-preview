(() => {
  const panel = document.querySelector('.comparison');
  const toggle = panel.querySelector('button');
  const links = [...panel.querySelectorAll('a')];
  const index = links.findIndex(link => link.hasAttribute('aria-current'));
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
  });
  document.addEventListener('keydown', event => {
    if (panel.getBoundingClientRect().bottom <= document.querySelector('.masthead').offsetHeight ||
        event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.altKey || event.metaKey || event.ctrlKey || event.repeat ||
        document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    if (key === 'h') {
      toggle.click();
      toggle.focus({preventScroll:true});
      return;
    }
    let next;
    if (key === 'arrowright') next = (index + 1) % links.length;
    if (key === 'arrowleft') next = (index + links.length - 1) % links.length;
    if (/^[123]$/.test(key)) next = Number(key) - 1;
    if (next !== undefined) {
      event.preventDefault();
      links[next].click();
    }
  });
})();
