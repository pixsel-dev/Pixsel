export function mountTicketButtons(demo) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function paintTicket(context, metrics, stubPose, panelPose) {
    const {height, stubWidth, panelOffset, panelWidth, radius} = metrics;
    const middle = height / 2;
    const left = (x, y) => [
      stubWidth + stubPose.e + (x - stubWidth) * stubPose.a + (y - middle) * stubPose.c,
      middle + stubPose.f + (x - stubWidth) * stubPose.b + (y - middle) * stubPose.d,
    ];
    const right = (x, y) => [panelOffset + panelPose.e + x, y];
    const leftJoin = left(stubWidth, middle)[0];
    const rightJoin = right(0, middle)[0];
    const seam = (leftJoin + rightJoin) / 2;
    const span = rightJoin - leftJoin;
    const extension = span - (panelOffset - stubWidth);
    const halfBridge = Math.max(height * .145, height * .205 - extension * .275);
    const top = middle - halfBridge;
    const bottom = middle + halfBridge;
    const turn = (top - radius) * .8;
    const handle = span * .21;
    const move = point => context.moveTo(...point);
    const line = point => context.lineTo(...point);
    const corner = (control, end) => context.quadraticCurveTo(...control, ...end);
    const curve = (first, second, end) => context.bezierCurveTo(...first, ...second, ...end);

    context.beginPath();
    move(left(radius, 0));
    line(left(stubWidth - radius, 0));
    corner(left(stubWidth, 0), left(stubWidth, radius));

    // The bridge handles follow each shoulder, so the outline has a shared tangent at every join.
    curve(left(stubWidth, radius + turn), [seam - handle, top], [seam, top]);
    curve([seam + handle, top], right(0, radius + turn), right(0, radius));

    corner(right(0, 0), right(radius, 0));
    line(right(panelWidth - radius, 0));
    corner(right(panelWidth, 0), right(panelWidth, radius));
    line(right(panelWidth, height - radius));
    corner(right(panelWidth, height), right(panelWidth - radius, height));
    line(right(radius, height));
    corner(right(0, height), right(0, height - radius));

    curve(right(0, height - radius - turn), [seam + handle, bottom], [seam, bottom]);
    curve([seam - handle, bottom], left(stubWidth, height - radius - turn), left(stubWidth, height - radius));

    corner(left(stubWidth, height), left(stubWidth - radius, height));
    line(left(radius, height));
    corner(left(0, height), left(0, height - radius));
    line(left(0, radius));
    corner(left(0, 0), left(radius, 0));
    context.closePath();
    context.fill();
  }

  for (const ticket of demo.querySelectorAll('.ticket')) {
    const outline = document.createElement('canvas');
    const context = outline.getContext('2d');
    if (!context) continue;
    outline.className = 'ticket-outline';
    outline.setAttribute('aria-hidden', 'true');
    ticket.prepend(outline);

    const stub = ticket.querySelector('.ticket-stub');
    const panel = ticket.querySelector('.ticket-panel');
    let metrics;
    let frame = 0;

    function paint() {
      context.clearRect(-metrics.bleed, -metrics.bleed, outline.clientWidth, outline.clientHeight);
      paintTicket(context, metrics, new DOMMatrixReadOnly(getComputedStyle(stub).transform), new DOMMatrixReadOnly(getComputedStyle(panel).transform));
    }

    function measure() {
      const ratio = window.devicePixelRatio || 1;
      const bleed = -parseFloat(getComputedStyle(outline).left);
      const stubStyle = getComputedStyle(stub);
      const panelStyle = getComputedStyle(panel);
      outline.width = Math.round(outline.clientWidth * ratio);
      outline.height = Math.round(outline.clientHeight * ratio);
      context.setTransform(ratio, 0, 0, ratio, ratio * bleed, ratio * bleed);
      context.fillStyle = stubStyle.getPropertyValue('--paper').trim();
      metrics = {
        bleed,
        height: parseFloat(stubStyle.height),
        stubWidth: parseFloat(stubStyle.width),
        panelOffset: panel.offsetLeft,
        panelWidth: parseFloat(panelStyle.width),
        radius: parseFloat(stubStyle.borderTopLeftRadius),
      };
      paint();
      ticket.setAttribute('data-drawn', '');
    }

    function syncFrame() {
      paint();
      frame = 0;
      if (stub.getAnimations().some(animation => animation.playState === 'running')) schedulePaint();
    }

    function schedulePaint() {
      if (!frame) frame = requestAnimationFrame(syncFrame);
    }

    measure();
    new ResizeObserver(measure).observe(ticket);
    window.addEventListener('resize', measure);
    reducedMotion.addEventListener('change', schedulePaint);
    for (const event of ['transitionrun', 'transitionend', 'transitioncancel']) {
      stub.addEventListener(event, change => {
        if (change.target === stub && change.propertyName === 'transform') schedulePaint();
      });
    }
  }

  demo.addEventListener('click', event => {
    const ticket = event.target.closest('.ticket');
    if (!ticket) return;

    const wasSelected = ticket.getAttribute('aria-pressed') === 'true';
    demo.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    ticket.setAttribute('aria-pressed', String(!wasSelected));
  });
}
