// Settings: connected channels (profile, plan and session are plain HTML in dashboard.html).
(() => {
  dx.views.settings = { draw() {
    dx.$('#set-ch').innerHTML = ['YouTube', 'Instagram', 'LinkedIn', 'X'].map(c => `<li><span>${c}</span><button class="btn line sm" type="button">Connect</button></li>`).join('');
  } };
})();
