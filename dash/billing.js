(() => {
  const { $ } = dx;
  let access = null, checkoutLoading = null, busy = false, refreshing = null, lastError = '';
  async function api(path, body) {
    const { data } = await vedhemSb.auth.getSession();
    if (!data.session) throw Error('Please sign in again.');
    const r = await fetch(vedhemConfig.apiBase + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + data.session.access_token, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000) });
    const json = await r.json();
    if (!r.ok) throw Error(json.error || 'Could not connect.');
    return json;
  }
  function lock() {
    $('.ai-chat').hidden = true;
    $('.ai-chat').inert = true;
    $('#ai-lock').hidden = true;
    $('#ai-new').disabled = true;
    $('#ai-export').disabled = true;
    $('#ai-generate').disabled = true;
    $('#v-ai').classList.add('ai-locked');
  }
  function paint() {
    const pro = !!(access?.pro || access?.admin);
    if (!pro) lock(); else {
      $('.ai-chat').hidden = false;
      $('.ai-chat').inert = false;
      $('#ai-lock').hidden = true;
      $('#ai-new').disabled = false;
      $('#ai-export').disabled = false;
      $('#v-ai').classList.remove('ai-locked');
      if ($('#ai-pricing-dialog').open) $('#ai-pricing-dialog').close();
    }
    $('#billing-plan').textContent = access?.admin ? 'Admin · all Pro features unlocked' : pro ? 'Vedhem Pro' : access ? 'Vedhem Free' : 'Plan not verified';
    $('#billing-usage').textContent = access?.admin ? 'Admin access' : pro ? 'Pro active' : '';
    $('#billing-upgrade').hidden = pro;
    $('#billing-upgrade').disabled = busy || !access?.checkoutReady;
    $('#ai-generate').disabled = !pro;
    dx.setAiBrandText($('#ai-lock-message'), 'Vedhem AI is included with Pro. Upgrade in Settings to start creating.');
  }
  async function refresh() {
    if (refreshing) return refreshing;
    const buttons = [$('#billing-refresh'), $('#ai-pricing-refresh')], labels = buttons.map(b => b.textContent);
    buttons.forEach(b => {
      b.disabled = true;
      b.textContent = 'Checking…';
    });
    $('#billing-message').textContent = 'Checking your plan…';
    $('#ai-pricing-status').textContent = 'Checking your access…';
    refreshing = (async () => {
      try {
        try {
          access = await api('/api/billing/status');
        } catch (backendError) {
          const { data, error } = await vedhemSb.rpc('billing_access').abortSignal(AbortSignal.timeout(10000));
          if (error || !data || typeof data.pro !== 'boolean' || typeof data.admin !== 'boolean') throw backendError;
          access = { ...data, checkoutReady: false, aiReady: false };
        }
        lastError = '';
        const text = access.admin ? 'Admin access confirmed.' : access.pro ? 'Pro access confirmed.' : 'Your current plan is Free.';
        $('#billing-message').textContent = text;
        $('#ai-pricing-status').textContent = text;
      } catch (error) {
        access = null;
        lastError = error.name === 'TimeoutError' ? 'The plan check timed out. Please try again.' : error.message;
        $('#billing-message').textContent = lastError;
        $('#ai-pricing-status').textContent = lastError;
      } finally {
        paint();
        buttons.forEach((b, i) => {
          b.disabled = false;
          b.textContent = labels[i];
        });
      }
      return access;
    })();
    try {
      return await refreshing;
    } finally {
      refreshing = null;
    }
  }
  async function checkout() {
    if (busy) return;
    busy = true;
    paint();
    try {
      if (!access?.aiReady) throw Error('AI service setup is pending. Checkout is unavailable until it is ready.');
      if (!window.Razorpay) {
        checkoutLoading = checkoutLoading || new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = resolve;
          s.onerror = () => {
            checkoutLoading = null;
            reject(Error('Could not load secure checkout.'));
          };
          document.head.append(s);
        });
        await checkoutLoading;
      }
      const order = await api('/api/billing/order', {});
      const checkout = new Razorpay({        
key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency, name: 'Vedhem', description: 'Pro · 30-day pass · no automatic renewal', handler: async payment => {
          try {
            $('#billing-message').textContent = 'Verifying payment…';
            await api('/api/billing/verify', payment);
            await refresh();
            $('#billing-message').textContent = 'Payment verified. Pro is unlocked.';
          } catch (error) {
            $('#billing-message').textContent = error.message + ' If payment was deducted, use Refresh plan after confirmation.';
          }
        }, modal: {          
ondismiss: () => {
            $('#billing-message').textContent = 'Checkout closed. Your plan updates only after a verified payment.';
          }        
}      
});
      checkout.on('payment.failed', () => $('#billing-message').textContent = 'Payment did not complete. You can retry checkout.');
      checkout.open();
    } catch (error) {
      $('#billing-message').textContent = error.message;
    } finally {
      busy = false;
      paint();
    }
  }
  $('#billing-upgrade').onclick = checkout;
  $('#billing-refresh').onclick = refresh;
  $('#ai-access-retry').onclick = () => dx.aiOpen?.();
  dx.billing = {    
get access() {
      return access;
    }, get error() {
      return lastError;
    }, api, refresh, lock, async allowed() {
      const a = await refresh();
      return !!(a?.pro || a?.admin);
    }  
};
})();
