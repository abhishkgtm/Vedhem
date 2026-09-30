// Login + signup: field checks, password toggle, strength meter and submit.
(() => {
  // Point these at your backend when it exists. Each receives a JSON POST.
  // Login sends { email, password }. Signup sends { name, email, password }.
  // Reply with { redirect: "url" } on success, or a non-2xx status with { message: "..." } on failure.
  const ENDPOINTS = { login: '', signup: '' };
  const AFTER_AUTH = 'index.html'; // used when the reply has no redirect

  const form = document.querySelector('.au-form');
  if (!form) return;
  const kind = form.dataset.kind;
  const btn = form.querySelector('.au-submit');
  const note = form.querySelector('.au-note');
  const label = btn.firstChild.textContent;

  const checks = {
    name: v => v.trim().length >= 2 || 'Enter your name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email address, like you@example.com.',
    password: v => kind === 'login'
      ? (v.length > 0 || 'Enter your password.')
      : (v.length >= 8 || 'Use at least 8 characters.')
  };

  const fields = [...form.querySelectorAll('input')].filter(i => checks[i.name]);
  const err = i => document.getElementById(i.id + '-err');

  const validate = i => {
    const r = checks[i.name](i.value), ok = r === true;
    i.setAttribute('aria-invalid', !ok);
    err(i).hidden = ok;
    err(i).textContent = ok ? '' : r;
    return ok;
  };

  fields.forEach(i => {
    i.addEventListener('blur', () => { if (i.value) validate(i); });
    i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') validate(i); });
  });

  // Show / hide password
  form.querySelectorAll('.au-eye').forEach(b => b.addEventListener('click', () => {
    const input = document.getElementById(b.dataset.for), show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', show);
    b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));

  // Strength meter (signup only)
  const meter = form.querySelector('.au-meter'), hint = form.querySelector('.au-hint');
  if (meter) {
    const words = ['Use at least 8 characters.', 'Okay. Add capitals and numbers to strengthen it.', 'Good.', 'Strong.'];
    form.querySelector('#password').addEventListener('input', e => {
      const v = e.target.value;
      const s = v.length < 8 ? 0 : 1 + (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) ? 1 : 0) + (v.length >= 12 ? 1 : 0);
      meter.dataset.s = s;
      hint.textContent = words[s];
    });
  }

  const say = (msg, bad) => { note.textContent = msg; note.classList.toggle('bad', !!bad); };
  const busy = on => { btn.setAttribute('aria-busy', on); btn.firstChild.textContent = on ? (kind === 'login' ? 'Logging in…' : 'Creating account…') : label; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    say('');
    const results = fields.map(validate);
    if (results.includes(false)) { fields[results.indexOf(false)].focus(); return; }

    const url = ENDPOINTS[kind];
    if (!url) { say('Accounts are not connected yet, so nothing was sent.', true); return; }

    const data = {};
    fields.forEach(i => { data[i.name] = i.name === 'password' ? i.value : i.value.trim(); });
    busy(true);
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(data) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { say(body.message || 'That did not work. Check your details and try again.', true); busy(false); return; }
      location.href = body.redirect || AFTER_AUTH;
    } catch (x) {
      say('Cannot reach the server. Check your connection and try again.', true);
      busy(false);
    }
  });
})();
