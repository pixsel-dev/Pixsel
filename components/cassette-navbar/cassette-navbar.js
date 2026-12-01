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

  function toggleWorks() {
    const open = works.getAttribute('aria-expanded') === 'true';
    if (!open && works.getAttribute('aria-current') !== 'page') activate('#works');
    setOpen(!open);
  }

  function activateControl(control) {
    if (control === works) {
      toggleWorks();
      return;
    }
    const hash = control.getAttribute('href');
    if (hash?.startsWith('#')) activate(hash);
    setOpen(false);
    if (menu.contains(control)) works.focus({preventScroll: true});
  }

  let touchPress;
  let handledTap;
  // A sandboxed preview can receive pointer events even when a touch click is suppressed.
  if (sandboxed) {
    navbar.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      const control = event.target.closest('button, a[href^="#"]');
      if (control) touchPress = {control, id: event.pointerId, x: event.clientX, y: event.clientY};
    });
    navbar.addEventListener('pointercancel', event => {
      if (touchPress?.id === event.pointerId) touchPress = undefined;
    });
    navbar.addEventListener('pointerup', event => {
      if (touchPress?.id !== event.pointerId) return;
      const {control, x, y} = touchPress;
      touchPress = undefined;
      if (!control.contains(event.target) || Math.hypot(event.clientX - x, event.clientY - y) > 12) return;
      handledTap = {control, time: performance.now()};
      activateControl(control);
    });
  }
  navbar.addEventListener('click', event => {
    const control = event.target.closest('button, a');
    if (!control || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (control.getAttribute('href')?.startsWith('#')) {
      event.preventDefault();
    }
    const followsTap = handledTap?.control === control && performance.now() - handledTap.time < 550;
    if (event.detail === 0 || !followsTap) activateControl(control);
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
