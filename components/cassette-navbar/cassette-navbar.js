export function mountCassetteNavbar(navbar) {
  const works = navbar.querySelector('.works-key');
  const menu = navbar.querySelector('.works-menu');
  const keys = [...navbar.querySelectorAll('[data-section]')];
  const categories = [...menu.querySelectorAll('a')];
  const sandboxed = location.protocol === 'about:';

  function select(hash) {
    const category = categories.find(link => link.hash === hash);
    const section = keys.find(key => '#' + key.dataset.section === hash) ?? works;
    for (const key of keys) {
      if (key === section) key.setAttribute('aria-current', 'page');
      else key.removeAttribute('aria-current');
    }
    for (const link of categories) {
      if (link === category) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  function activate(hash) {
    // The parent preview supplies a base URL for assets, so keep selections local in srcdoc.
    if (!sandboxed) location.hash = hash;
    select(hash);
  }

  function setOpen(open) {
    navbar.toggleAttribute('data-open', open);
    works.setAttribute('aria-expanded', String(open));
    menu.inert = !open;
    menu.setAttribute('aria-hidden', String(!open));
  }

  works.addEventListener('click', () => {
    const open = works.getAttribute('aria-expanded') === 'true';
    if (!open && works.getAttribute('aria-current') !== 'page') activate('#works');
    setOpen(!open);
  });

  navbar.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash?.startsWith('#') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      activate(hash);
    }
    setOpen(false);
    if (menu.contains(link)) works.focus({preventScroll: true});
  });

  document.addEventListener('pointerdown', event => {
    if (!navbar.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!navbar.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || works.getAttribute('aria-expanded') !== 'true') return;
    event.preventDefault();
    setOpen(false);
    works.focus({preventScroll: true});
  });
  window.addEventListener('hashchange', () => select(location.hash));
  select(location.hash);
}
