// Settings: connected channels (profile, plan and session are plain HTML in dashboard.html).
// Channels picked in onboarding come from dx.connections; the rest keep a Connect button.
(() => {
  dx.views.settings = { draw() {
    const conn = dx.connections || {};
    dx.$('#set-ch').innerHTML = [['youtube', 'YouTube'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['x', 'X']].map(([id, name]) => {
      const c = conn[id];
      return c
        ? `<li><span>${name}<small>@${dx.esc(String(c.handle || '').replace(/^@/, ''))}</small></span><em class="set-on">Connected</em></li>`
        : `<li><span>${name}</span><button class="btn line sm" type="button">Connect</button></li>`;
    }).join('');
  } };
})();
