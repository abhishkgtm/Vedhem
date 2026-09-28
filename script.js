// VEDHEM shared script: mark the current page in the nav
document.querySelectorAll('.links a').forEach(a => {
  if (a.getAttribute('href') === location.pathname.split('/').pop()) a.setAttribute('aria-current', 'page');
});
