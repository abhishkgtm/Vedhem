(() => {
 const {$}=dx;let access=null,checkoutLoading=null,busy=false;
 async function api(path,body){const {data}=await vedhemSb.auth.getSession();if(!data.session)throw Error('Please sign in again.');const r=await fetch(vedhemConfig.apiBase+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(60000)});const json=await r.json();if(!r.ok)throw Error(json.error||'Could not connect.');return json;}
 function paint(){
  const pro=!!access?.pro;$('#ai-lock').hidden=pro;$('.ai-chat').hidden=!pro;$('#ai-new').disabled=!pro;
  $('#billing-plan').textContent=access?.admin?'Admin · all Pro features unlocked':pro?'Vedhem Pro':'Vedhem Free';
  $('#billing-usage').textContent=access?.admin?'Free admin access for your verified account.':pro?`${access.used} / ${access.limit} AI requests used this calendar month. Access until ${new Date(access.expiresAt).toLocaleDateString()}.`:'Upgrade to unlock Vedhem AI. Your existing personal tools remain available.';
  $('#billing-upgrade').hidden=pro;$('#billing-upgrade').disabled=busy||!access?.checkoutReady;
  $('#ai-generate').disabled=!pro;$('#ai-lock-message').textContent='Vedhem AI is included with Pro. Upgrade in Settings to start creating.';
 }
 async function refresh(){try{access=await api('/api/billing/status');$('#billing-message').textContent=access.aiReady?'':'AI service setup is pending. Please wait before purchasing for AI access.';}catch(error){access=null;$('#billing-message').textContent=error.message;$('#ai-lock-message').textContent=error.message;}paint();if(!access)$('#ai-lock-message').textContent='We could not verify your plan. Open Settings to retry.';return access;}
 async function checkout(){if(busy)return;busy=true;paint();try{
  if(!access?.aiReady)throw Error('AI service setup is pending. Checkout is unavailable until it is ready.');
  if(!window.Razorpay){checkoutLoading=checkoutLoading||new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=resolve;s.onerror=()=>{checkoutLoading=null;reject(Error('Could not load secure checkout.'));};document.head.append(s);});await checkoutLoading;}
  const order=await api('/api/billing/order',{});
  const checkout=new Razorpay({key:order.keyId,order_id:order.orderId,amount:order.amount,currency:order.currency,name:'Vedhem',description:'Pro · 30-day pass · no automatic renewal',handler:async payment=>{try{$('#billing-message').textContent='Verifying payment…';await api('/api/billing/verify',payment);await refresh();$('#billing-message').textContent='Payment verified. Pro is unlocked.';}catch(error){$('#billing-message').textContent=error.message+' If payment was deducted, use Refresh plan after confirmation.';}},modal:{ondismiss:()=>{$('#billing-message').textContent='Checkout closed. Your plan updates only after a verified payment.';}}});
  checkout.on('payment.failed',()=>$('#billing-message').textContent='Payment did not complete. You can retry checkout.');checkout.open();
 }catch(error){$('#billing-message').textContent=error.message;}finally{busy=false;paint();}}
 $('#billing-upgrade').onclick=checkout;$('#billing-refresh').onclick=refresh;
 dx.billing={get access(){return access;},api,refresh,async allowed(){const a=await refresh();return !!a?.pro;}};
})();
