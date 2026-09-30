// Dashboard guard: only signed-in users see the page. Everyone else goes to the login page.
(() => {
  const sb = window.vedhemSb, main = document.querySelector('.db');
  const leave = () => location.replace('login.html');
  if (!sb) { leave(); return; }

  const show = session => {
    const u = session.user, meta = u.user_metadata || {};
    const name = (meta.name || u.email.split('@')[0]).trim().split(' ')[0];
    document.querySelectorAll('[data-name]').forEach(e => { e.textContent = name; });
    document.querySelectorAll('[data-email]').forEach(e => { e.textContent = u.email; });
    main.hidden = false;
  };

  sb.auth.getSession().then(({ data }) => data.session ? show(data.session) : leave());
  sb.auth.onAuthStateChange((_e, session) => { if (!session) leave(); }); // logged out in another tab

  document.getElementById('db-out').addEventListener('click', async () => {
    try { await sb.auth.signOut(); } catch (x) {}
    location.href = 'index.html';
  });
})();
