// A tab-local conversation. Keys are never stored or sent through Vedhem's servers.
(() => {
  const {$}=dx;let messages=[],busy=false,controller=null,requestId=0;
  const system={role:'system',content:'You are Vedhem AI, a practical creative partner for YouTube creators. Help with YouTube video and Shorts ideas, hooks, scripts, titles, descriptions and realistic content plans. Ask concise questions when context is missing. YouTube is the only social media service promoted by Vedhem. Help with custom creative briefs too, even without a channel connection. Do not name or promote other social media services in your replies; if the user mentions one, refer to custom content generically and continue helping. Never claim integrations beyond YouTube. Be clear and specific. Never invent facts, performance statistics or endorsements. Keep responses useful and concise.'};
  const status=text=>$('#ai-status').textContent=text;
  const scroll=()=>{const log=$('#ai-messages');log.scrollTop=log.scrollHeight;};
  const resize=()=>{const input=$('#ai-brief');input.style.height='auto';input.style.height=Math.min(160,input.scrollHeight)+'px';};
  const draw=()=>{
    const log=$('#ai-messages');log.replaceChildren();$('#ai-welcome').hidden=messages.length>0;
    for(let n=0;n<messages.length;n++){
      const message=messages[n],article=document.createElement('article');article.className='ai-message ai-'+message.role;
      const label=document.createElement('small');label.textContent=message.role==='user'?'You':'Vedhem AI';
      const content=document.createElement('div');content.className='ai-message-text';content.textContent=message.content;article.append(label,content);
      if(message.role==='assistant'){
        const actions=document.createElement('div');actions.className='ai-message-actions';
        for(const [action,text] of [['copy','Copy'],['save','Add to planner']]){const button=document.createElement('button');button.type='button';button.textContent=text;button.dataset.action=action;button.dataset.index=n;actions.append(button);}article.append(actions);
      }
      log.append(article);
    }
    if(busy){const pending=document.createElement('p');pending.className='ai-thinking';pending.textContent='Vedhem AI is thinking…';log.append(pending);}scroll();
  };
  const controls=()=>{
    $('#ai-generate').disabled=busy;$('#ai-stop').hidden=!busy;$('#ai-provider').disabled=busy;
    $('#ai-messages').setAttribute('aria-busy',String(busy));
  };
  const reply=async()=>{
    if(busy)return;
    const key=$('#ai-key').value.trim();if(!key){$('#ai-settings').open=true;$('#ai-key').focus();status('Connect your provider to start chatting.');return;}
    const provider=$('#ai-provider').value,url=provider==='openai'?'https://api.openai.com/v1/chat/completions':'https://api.x.ai/v1/chat/completions';
    const current=++requestId,activeController=new AbortController();busy=true;controller=activeController;const timeout=setTimeout(()=>activeController.abort('timeout'),60000);
    controls();$('#ai-retry').hidden=true;status('');draw();
    try{
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},signal:activeController.signal,body:JSON.stringify({model:provider==='openai'?'gpt-4o-mini':'grok-3-mini',max_tokens:1200,messages:[system,...messages.slice(-16).map(({role,content})=>({role,content}))]})});
      if(!res.ok)throw Error(res.status===401?'Your provider key was rejected. Check AI connection and try again.':res.status===429?'Your provider quota or rate limit was reached. Try again later.':'The provider could not reply. Check your provider account and try again.');
      const data=await res.json(),text=data.choices?.[0]?.message?.content;
      if(typeof text!=='string'||!text.trim())throw Error('The provider returned an empty reply. Try again.');
      if(current!==requestId)return;
      messages.push({role:'assistant',content:text.trim().slice(0,20000)});status('');
    }catch(err){
      if(current!==requestId)return;
      status(activeController.signal.aborted?(activeController.signal.reason==='timeout'?'The reply timed out. You can retry.':'Reply stopped. You can retry or send a new message.'):err.name==='TypeError'?'Cannot reach your provider. Check your connection and the provider’s browser access policy.':err.message);
      $('#ai-retry').hidden=false;
    }finally{clearTimeout(timeout);if(current===requestId){busy=false;controller=null;controls();draw();$('#ai-brief').focus({preventScroll:true});}}
  };
  $('#ai-form').addEventListener('submit',async e=>{
    e.preventDefault();const input=$('#ai-brief'),text=input.value.trim();if(!text||busy)return;
    if(!$('#ai-key').value.trim()){$('#ai-settings').open=true;$('#ai-key').focus();status('Connect your provider to start chatting. Your message is kept below.');return;}
    if(messages.length>=80){status('Start a new chat to keep your conversation manageable. Copy any replies you want to keep first.');return;}
    messages.push({role:'user',content:text});input.value='';resize();await reply();
  });
  $('#ai-brief').addEventListener('input',resize);
  $('#ai-brief').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)$('#ai-form').requestSubmit();}});
  document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{$('#ai-brief').value=b.dataset.prompt;resize();$('#ai-brief').focus();}));
  $('#ai-key').addEventListener('input',()=>{$('#ai-connection-state').textContent=$('#ai-key').value.trim()?'Ready in this tab':'Connect your provider';});
  $('#ai-stop').addEventListener('click',()=>controller?.abort());$('#ai-retry').addEventListener('click',reply);
  $('#ai-new').addEventListener('click',()=>{
    if((messages.length||$('#ai-brief').value.trim())&&!confirm('Start a new chat? This conversation is only kept in this tab.'))return;
    requestId++;controller?.abort();controller=null;busy=false;messages=[];$('#ai-brief').value='';$('#ai-retry').hidden=true;status('');resize();controls();draw();$('#ai-brief').focus();
  });
  $('#ai-messages').addEventListener('click',async e=>{
    const button=e.target.closest('[data-action]');if(!button)return;const message=messages[Number(button.dataset.index)];if(!message||message.role!=='assistant')return;
    if(button.dataset.action==='copy'){try{await navigator.clipboard.writeText(message.content);status('Reply copied.');}catch{status('Select the reply text to copy it.');}return;}
    if(message.content.length>8000){status('This reply is too long for one planner brief. Copy it or ask for a shorter version.');return;}
    const prompt=messages.slice(0,Number(button.dataset.index)).findLast(m=>m.role==='user');
    dx.newPost({t:(prompt?.content||'Vedhem AI draft').slice(0,120),ch:'YouTube',s:'draft',notes:message.content});
  });
  dx.views.ai={draw(){resize();}};
})();
