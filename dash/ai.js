// Vedhem AI: Pro only. Free plan sees the locked card (the shell opens the plans popup).
(() => {
  const { $ } = dx;
  dx.views.ai = { draw() {
    $('#ai-lock').hidden = dx.plan !== 'free';
    $('#ai-pro').hidden = dx.plan === 'free';
  } };
})();
