// Dashboard section: Settings
(window.vedhemViews = window.vedhemViews || []).push({
  id: 'settings',
  title: 'Settings',
  html: `
    <h2>Settings</h2>
    <p class="db-sub">Your account details.</p>
    <div class="db-grid" style="max-width:640px">
      <section class="db-card" aria-labelledby="pf">
        <h3 id="pf">Profile</h3>
        <dl class="dx-dl" style="margin-top:14px">
          <div><dt>Name</dt><dd data-name>there</dd></div>
          <div><dt>Email</dt><dd data-email></dd></div>
        </dl>
      </section>
      <section class="db-card" aria-labelledby="ss">
        <h3 id="ss">Session</h3>
        <p class="db-sub">Log out on this device. You can log back in any time.</p>
        <button class="btn line js-out dx-card-btn" type="button">Log out</button>
      </section>
    </div>`
});
