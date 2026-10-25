// Supabase client (shared by every page) + header state: "Log in / Get started" becomes "Log out" when signed in.
(() => {
  // The anon key is public by design. Access is controlled by Supabase Row Level Security, not by hiding this key.
  const SUPABASE_URL = 'https://czkmhptdwjspmjwbyhoc.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6a21ocHRkd2pzcG1qd2J5aG9jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA3NzQ1MzgsImV4cCI6MjEwNjM1MDUzOH0.IHFnljQ3vGdUTQcy1G9CfnagX6KhpOs6Sbxl3SjjoYs';

  if (!window.supabase) return; // CDN blocked or offline: the site still works, just without accounts
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  window.vedhemSb = sb;

  const loginLinks = document.querySelectorAll('.acts a.login, .mnav a[href="login.html"]');
  // Only the signup action becomes Dashboard; Studio and other buttons keep their destinations.
  const ctaLinks = document.querySelectorAll('.acts a[href="signup.html"], .mnav a[href="signup.html"]');

  const paint = on => {
    loginLinks.forEach(a => {
      if (!a.dataset.label) { a.dataset.label = a.textContent; a.dataset.href = a.getAttribute('href'); }
      a.textContent = on ? 'Log out' : a.dataset.label;
      a.setAttribute('href', on ? '#' : a.dataset.href);
      a.dataset.out = on ? '1' : '';
    });
    ctaLinks.forEach(a => {
      if (!a.dataset.label) { a.dataset.label = a.textContent; a.dataset.href = a.getAttribute('href'); }
      a.textContent = on ? 'Dashboard' : a.dataset.label;
      a.setAttribute('href', on ? 'dashboard.html' : a.dataset.href);
    });
  };

  loginLinks.forEach(a => a.addEventListener('click', async e => {
    if (a.dataset.out !== '1') return;
    e.preventDefault();
    try { await sb.auth.signOut(); } catch (x) {}
    location.href = 'index.html';
  }));

  sb.auth.getSession().then(({ data }) => paint(!!data.session));
  sb.auth.onAuthStateChange((_event, session) => paint(!!session)); // also follows logins/logouts in other tabs
})();
