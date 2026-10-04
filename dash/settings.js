// Settings: connected YouTube channel.
(() => {
  dx.views.settings = { draw() {
    const yt = dx.connections?.youtube;
    dx.$('#set-ch').innerHTML = yt
      ? `<li><span>YouTube<small>@${dx.esc(String(yt.handle || '').replace(/^@/, ''))}</small></span><em class="set-on">Connected</em></li>`
      : '<li><span>YouTube</span><button class="btn line sm" type="button">Connect</button></li>';
  } };
})();
