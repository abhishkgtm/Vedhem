// Login, signup, forgot password and reset password: field checks, password toggle, strength meter and Supabase.
// The Supabase client is created in session.js (window.vedhemSb).
(() => {
  // Only a known destination is accepted; never redirect to an arbitrary URL.
  const studio = new URLSearchParams(location.search).get('next') === 'studio';
  const AFTER_AUTH = studio ? '/dashboard#studio' : '/dashboard';
  const callbackURL = page => new URL(page + '.html' + (studio ? '?next=studio' : ''), location.origin).href;
  const authURL = page => new URL(page + (studio ? '?next=studio' : ''), location.href).href;
  if (studio) document.querySelectorAll('a[href]').forEach(link => {
    if (['/login', '/signup', '/forgot', '/reset'].includes(link.getAttribute('href'))) {
      link.href = authURL(link.getAttribute('href'));
    }
  });

  const form = document.querySelector('.au-form');
  if (!form) return;
  const kind = form.dataset.kind; // login | signup | forgot | reset
  const btn = form.querySelector('.au-submit');
  const note = form.querySelector('.au-note');
  const label = btn.firstChild.textContent;
  const sb = window.vedhemSb || null;

  const say = (msg, bad) => { note.textContent = msg; note.classList.toggle('bad', !!bad); };
  const busyText = { login: 'Logging in…', signup: 'Creating account…', forgot: 'Sending…', reset: 'Updating…' };
  const busy = on => { btn.setAttribute('aria-busy', on); btn.firstChild.textContent = on ? busyText[kind] : label; };
  const lock = () => { form.querySelectorAll('input').forEach(i => { i.disabled = true; }); btn.disabled = true; };

  // Logged-in users have no reason to see login/signup. Forgot/reset must stay reachable (a recovery link creates a session).
  if (sb && (kind === 'login' || kind === 'signup')) {
    sb.auth.getSession().then(({ data }) => { if (data.session) location.replace(AFTER_AUTH); });
  }

  // Reset page: the emailed link signs the user in temporarily. No session means the link is invalid or expired.
  if (kind === 'reset') {
    if (!sb) { say('Cannot reach the sign-in service. Check your connection and try again.', true); lock(); }
    else sb.auth.getSession().then(({ data }) => {
      if (!data.session) { say('This reset link is invalid or has expired. Request a new one below.', true); lock(); }
    });
  }

  // Back from Google: success is picked up by the getSession check above; a failure arrives as #error=... (or ?error=...)
  if (kind === 'login' || kind === 'signup') {
    const p = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1));
    if (p.get('error')) {
      say(p.get('error_code') === 'otp_expired'
        ? 'That link has expired. Log in, or sign up again to get a new one.'
        : 'Sign-in was cancelled or did not finish. Try again, or use your email.', true);
      history.replaceState(null, '', location.pathname);
    } else if (p.get('access_token') || p.get('code')) say('Signing you in…');
  }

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

  // Strength meter (signup + reset)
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

  // Google: Supabase sends the browser to the provider and back to /login, where the session is
  // picked up (see the getSession redirect above) and the user continues to AFTER_AUTH.
  const social = form.querySelectorAll('[data-provider]');
  const names = { google: 'Google' };
  const freeSocial = () => social.forEach(b => { b.disabled = false; b.removeAttribute('aria-busy'); });
  social.forEach(b => b.addEventListener('click', async () => {
    say('');
    if (!sb) { say('Cannot reach the sign-in service. Check your connection and try again.', true); return; }
    social.forEach(x => { x.disabled = true; });
    b.setAttribute('aria-busy', 'true');
    try {
      const { error } = await sb.auth.signInWithOAuth({
        provider: b.dataset.provider,
        options: { redirectTo: callbackURL('/login') }
      });
      if (error) throw error;
    } catch (x) {
      say('Could not start sign-in with ' + names[b.dataset.provider] + '. Try again, or use your email.', true);
      freeSocial();
    }
  }));
  addEventListener('pageshow', e => { if (e.persisted) freeSocial(); }); // back button after visiting the provider

  // Turn Supabase errors into plain language
  const friendly = m => {
    m = (m || '').toLowerCase();
    if (m.includes('invalid login')) return 'Wrong email or password. Try again.';
    if (m.includes('email not confirmed')) return 'Confirm your email first. Check your inbox for the link.';
    if (m.includes('already registered')) return 'An account with this email already exists. Log in instead.';
    if (m.includes('only request this after')) return 'Please wait a minute before requesting another link.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Wait a few minutes and try again.';
    if (m.includes('different from the old')) return 'Choose a password you have not used before.';
    if (m.includes('password') && (m.includes('characters') || m.includes('weak'))) return 'That password is too weak. Use at least 8 characters.';
    if (m.includes('session') || m.includes('not authenticated')) return 'This reset link has expired. Request a new one.';
    return 'That did not work. Check your details and try again.';
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    say('');
    const results = fields.map(validate);
    if (results.includes(false)) { fields[results.indexOf(false)].focus(); return; }

    if (!sb) { say('Cannot reach the sign-in service. Check your connection and try again.', true); return; }

    const data = {};
    fields.forEach(i => { data[i.name] = i.name === 'password' ? i.value : i.value.trim(); });
    busy(true);
    try {
      if (kind === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email: data.email, password: data.password });
        if (error) { say(friendly(error.message), true); busy(false); return; }
        location.href = AFTER_AUTH;

      } else if (kind === 'signup') {
        const { data: res, error } = await sb.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            data: { name: data.name },
            emailRedirectTo: callbackURL('/login') // retain Studio intent through email confirmation
          }
        });
        if (error) { say(friendly(error.message), true); busy(false); return; }
        // Email already registered: Supabase returns a user with no identities instead of an error
        if (res.user && res.user.identities && res.user.identities.length === 0) {
          say('An account with this email already exists. Log in instead.', true); busy(false); return;
        }
        if (res.session) { location.href = AFTER_AUTH; return; } // email confirmation is off
        say('Almost done. Check your email and click the link to confirm your account.');
        busy(false);
        lock();

      } else if (kind === 'forgot') {
        const { error } = await sb.auth.resetPasswordForEmail(data.email, {
          redirectTo: callbackURL('/reset')
        });
        if (error) { say(friendly(error.message), true); busy(false); return; }
        // Same message whether or not the account exists, so nobody can probe which emails are registered
        say('If an account exists for that email, a reset link is on its way. Check your inbox.');
        busy(false);

      } else if (kind === 'reset') {
        const { error } = await sb.auth.updateUser({ password: data.password });
        if (error) { say(friendly(error.message), true); busy(false); return; }
        say('Password updated. Taking you in…');
        lock();
        setTimeout(() => { location.href = AFTER_AUTH; }, 1000);
      }
    } catch (x) {
      say('Cannot reach the server. Check your connection and try again.', true);
      busy(false);
    }
  });
})();
