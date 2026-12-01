const gridDelays = [0, 2, 2, 1, 2, 0, 1, 1, 2, 2, 0, 1, 0, 2, 2, 1, 0, 2, 2, 2, 2, 0, 1, 0, 2];
const arrowPoints = [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [2, 0], [3, 1], [3, 3], [2, 4]];

export function mountShopNavigation(root, onSelect) {
  const events = new AbortController();
  const buttons = [...root.querySelectorAll('.shop-motion-button')];

  for (const button of buttons) {
    const label = document.createElement('span');
    label.className = 'shop-motion-label';
    const text = document.createElement('span');
    text.textContent = button.textContent.trim();
    label.append(text);

    const icon = document.createElement('span');
    icon.className = 'shop-motion-icon';
    icon.setAttribute('aria-hidden', 'true');

    const grid = document.createElement('span');
    grid.className = 'shop-motion-grid';
    gridDelays.forEach((delay, index) => {
      const dot = document.createElement('i');
      dot.style.setProperty('--delay', `${delay * 32}ms`);
      if (index % 5 === 0 || index % 5 === 4) dot.className = 'is-edge';
      grid.append(dot);
    });

    const arrow = document.createElement('span');
    arrow.className = 'shop-motion-arrow';
    arrowPoints.forEach(([x, y], index) => {
      const dot = document.createElement('i');
      dot.style.setProperty('--x', x);
      dot.style.setProperty('--y', y);
      dot.style.setProperty('--delay', `${(index % 3) * 32}ms`);
      arrow.append(dot);
    });

    icon.append(grid, arrow);
    button.replaceChildren(label, icon);
    button.addEventListener('click', () => onSelect(button.dataset.view), {signal: events.signal});
  }

  return () => events.abort();
}
