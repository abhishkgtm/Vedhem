// A tab-local conversation; authenticated server checks Pro before provider access.
(() => {
  const { $ } = dx;
  let messages = [], busy = false, controller = null, requestId = 0, submitting = false;
  const status = text => {
    dx.setAiBrandText($('#ai-status'), text);
    $('.ai-feedback').hidden = !text && $('#ai-retry').hidden;
  };
  const scroll = () => {
    const log = $('#ai-messages');
    log.scrollTop = log.scrollHeight;
  };
  const resize = () => {
    const input = $('#ai-brief');
    input.style.height = 'auto';
    input.style.height = Math.min(160, input.scrollHeight) + 'px';
  };
  const draw = () => {
    const log = $('#ai-messages');
    log.replaceChildren();
    $('#ai-welcome').hidden = messages.length > 0;
    $('.ai-conversation-tools').hidden = messages.length === 0;
    for (let n = 0; n < messages.length; n++) {
      const message = messages[n], article = document.createElement('article');
      article.className = 'ai-message ai-' + message.role;
      article.setAttribute('aria-label', message.role === 'user' ? 'Your message' : 'Vedhem AI reply');
      const content = document.createElement('div');
      content.className = 'ai-message-text';
      content.textContent = message.content;
      article.append(content);
      if (message.role === 'assistant') {
        const actions = document.createElement('div');
        actions.className = 'ai-message-actions';
        for (const [action, text] of [['copy', 'Copy'], ['save', 'Add to planner']]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = text;
          button.dataset.action = action;
          button.dataset.index = n;
          actions.append(button);
        }
        article.append(actions);
      }
      log.append(article);
    }
    if (busy) {
      const pending = document.createElement('p');
      pending.className = 'ai-thinking';
      dx.setAiBrandText(pending, 'Vedhem AI is thinking…');
      log.append(pending);
    }
    scroll();
  };
  const controls = () => {
    $('#ai-generate').disabled = busy || !(dx.billing.access?.pro || dx.billing.access?.admin);
    $('#ai-stop').hidden = !busy;
    $('#ai-messages').setAttribute('aria-busy', String(busy));
  };
  const reply = async () => {
    if (busy) return;
    if (!(dx.billing.access?.pro || dx.billing.access?.admin)) {
      status('Vedhem Pro is required to use AI.');
      return;
    }
    const current = ++requestId, activeController = new AbortController();
    busy = true;
    controller = activeController;
    const timeout = setTimeout(() => activeController.abort('timeout'), 60000);
    controls();
    $('#ai-retry').hidden = true;
    status('');
    draw();
    try {
      const { data: session } = await vedhemSb.auth.getSession();
      const res = await fetch(vedhemConfig.apiBase + '/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.session.access_token }, signal: activeController.signal, body: JSON.stringify({ messages: messages.slice(-16).map(({ role, content }) => ({ role, content })) }) });
      if (!res.ok) {
        const error = await res.json();
        throw Error(error.error || 'Vedhem AI could not reply.');
      }
      const data = await res.json(), text = data.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text.trim()) throw Error('The provider returned an empty reply. Try again.');
      if (current !== requestId) return;
      messages.push({ role: 'assistant', content: text.trim().slice(0, 20000) });
      status('');
    } catch (err) {
      if (current !== requestId) return;
      status(activeController.signal.aborted ? (activeController.signal.reason === 'timeout' ? 'The reply timed out. You can retry.' : 'Reply stopped. You can retry or send a new message.') : err.name === 'TypeError' ? 'Vedhem AI is temporarily unavailable. Please try again.' : err.message);
      $('#ai-retry').hidden = false;
    } finally {
      clearTimeout(timeout);
      if (current === requestId) {
        busy = false;
        controller = null;
        controls();
        draw();
        $('#ai-brief').focus({ preventScroll: true });
      }
    }
  };
  $('#ai-form').addEventListener('submit', async e => {
    e.preventDefault();
    const input = $('#ai-brief'), text = input.value.trim();
    if (!text || busy || submitting) return;
    submitting = true;
    try {
      // AI entry already verified this plan. Render immediately; the server rechecks
      // authentication, entitlement and quota on every request.
      if (!(dx.billing.access?.pro || dx.billing.access?.admin)) {
        status('Vedhem Pro is required. Your message is kept below.');
        return;
      }
      if (!dx.billing.access?.aiReady) {
        status('Your chat is ready. Replies will be available when Vedhem AI launches.');
        return;
      }
      if (messages.length >= 80) {
        status('Start a new chat to keep your conversation manageable. Copy any replies you want to keep first.');
        return;
      }
      const style = $('#ai-style').value;
      messages.push({ role: 'user', content: text + (style === 'balanced' ? '' : style === 'concise' ? '\n\nPlease keep your reply concise.' : '\n\nPlease provide a detailed, structured reply.') });
      input.value = '';
      resize();
      await reply();
    } finally {
      submitting = false;
    }
  });
  $('#ai-brief').addEventListener('input', resize);
  $('#ai-brief').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!busy) $('#ai-form').requestSubmit();
    }
  });
  document.querySelectorAll('[data-prompt]').forEach(b => b.addEventListener('click', () => {
    $('#ai-brief').value = b.dataset.prompt;
    resize();
    $('#ai-brief').focus();
  }));
  $('#ai-stop').addEventListener('click', () => controller?.abort());
  $('#ai-retry').addEventListener('click', reply);
  $('#ai-new').addEventListener('click', () => {
    if ((messages.length || $('#ai-brief').value.trim()) && !confirm('Start a new chat? This conversation is only kept in this tab.')) return;
    requestId++;
    controller?.abort();
    controller = null;
    busy = false;
    messages = [];
    $('#ai-brief').value = '';
    $('#ai-retry').hidden = true;
    status('');
    resize();
    controls();
    draw();
    $('#ai-brief').focus();
  });
  $('#ai-messages').addEventListener('click', async e => {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const message = messages[Number(button.dataset.index)];
    if (!message || message.role !== 'assistant') return;
    if (button.dataset.action === 'copy') {
      try {
        await navigator.clipboard.writeText(message.content);
        status('Reply copied.');
      } catch {
        status('Select the reply text to copy it.');
      }
      return;
    }
    if (message.content.length > 8000) {
      status('This reply is too long for one planner brief. Copy it or ask for a shorter version.');
      return;
    }
    const prompt = messages.slice(0, Number(button.dataset.index)).findLast(m => m.role === 'user');
    dx.newPost({ t: (prompt?.content || 'Vedhem AI draft').slice(0, 120), ch: 'YouTube', s: 'draft', notes: message.content });
  });
  const pricing = $('#ai-pricing-dialog');
  const closePricing = () => {
    pricing.close();
    if (location.hash === '#ai') location.hash = 'overview';
  };
  $('#ai-pricing-close').onclick = closePricing;
  pricing.addEventListener('cancel', e => {
    e.preventDefault();
    closePricing();
  });
  $('#ai-pricing-view').onclick = () => pricing.close();
  let opening = 0;
  dx.aiOpen = async () => {
    const turn = ++opening;
    // An unverified plan is neither Free nor Pro. Keep both interfaces gated.
    dx.billing.lock();
    if (!pricing.open) {
      $('#ai-lock').dataset.loading = 'true';
      $('#ai-lock-message').textContent = 'Getting things ready…';
      $('#ai-access-retry').hidden = true;
      $('#ai-lock').hidden = false;
    }
    const access = await dx.billing.refresh();
    if (turn !== opening || location.hash !== '#ai') return;
    $('#ai-lock').dataset.loading = 'false';
    resize();
    if (!access) {
      if (pricing.open) pricing.close();
      $('#ai-lock-message').textContent = dx.billing.error || 'We could not verify your access. Try again.';
      $('#ai-access-retry').hidden = false;
      $('#ai-lock').hidden = false;
      return;
    }
    $('#ai-pricing-status').textContent = access.pro || access.admin ? 'Access confirmed.' : 'Your current plan is Free.';
    if (!(access.pro || access.admin) && !pricing.open) pricing.showModal();
  };
  $('#ai-pricing-refresh').onclick = dx.aiOpen;
  addEventListener('hashchange', () => {
    if (location.hash !== '#ai') {
      opening++;
      if (pricing.open) pricing.close();
    }
  });
  $('#ai-export').onclick = () => {
    if (!messages.length) {
      status('Your conversation will appear here once you start chatting.');
      return;
    }
    const url = URL.createObjectURL(new Blob([messages.map(m => (m.role === 'user' ? 'You' : 'Vedhem AI') + ':\n' + m.content).join('\n\n')], { type: 'text/plain' })), a = document.createElement('a');
    a.href = url;
    a.download = 'vedhem-ai-chat.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  dx.views.ai = { draw: dx.aiOpen };
})();
