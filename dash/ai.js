(() => {
  const {$}=dx;let busy=false;
  $('#ai-form').addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;busy=true;$('#ai-generate').disabled=true;$('#ai-status').textContent='Writing your draft…';
    const provider=$('#ai-provider').value, key=$('#ai-key').value.trim();
    const url=provider==='openai'?'https://api.openai.com/v1/chat/completions':'https://api.x.ai/v1/chat/completions';
    try{
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},signal:AbortSignal.timeout(60000),body:JSON.stringify({
        model:provider==='openai'?'gpt-4o-mini':'grok-3-mini',max_tokens:1200,
        messages:[{role:'system',content:'You are a helpful creator writing assistant. Write concrete, original copy. Do not invent facts, performance statistics or endorsements. Use the requested format and tone.'},{role:'user',content:'Format: '+$('#ai-format').value+'\nTone: '+$('#ai-tone').value+'\nBrief: '+$('#ai-brief').value}]
      })});
      if(!res.ok)throw Error(res.status===401?'Your provider key was rejected. Check it and try again.':res.status===429?'Your provider quota or rate limit was reached. Please try later.':'The provider could not generate this draft. Check your provider account and try again.');
      const data=await res.json(),text=data.choices?.[0]?.message?.content;
      if(typeof text!=='string'||!text.trim())throw Error('The provider returned an empty draft. Please try again.');
      $('#ai-output').value=text;$('#ai-result').hidden=false;$('#ai-status').textContent='Draft ready. Review it before using it.';
    }catch(err){$('#ai-status').textContent=err.name==='TypeError'?'Cannot reach the provider from this browser. Check your connection and the provider’s browser access policy.':err.name==='TimeoutError'?'Generation timed out. Please try again.':err.message;}
    finally{busy=false;$('#ai-generate').disabled=false;}
  });
  $('#ai-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#ai-output').value);$('#ai-status').textContent='Copied to clipboard.';}catch{$('#ai-status').textContent='Select the draft text to copy it.';}});
  $('#ai-save').addEventListener('click',async()=>{
    const notes=$('#ai-output').value.trim();if(!notes)return;
    if(notes.length>2000){$('#ai-status').textContent='Shorten this draft to 2,000 characters before saving, or copy the full text.';return;}
    try{await dx.saveItem({t:$('#ai-brief').value.trim().slice(0,100)||'Writing studio draft',ch:'YouTube',s:'draft',notes,date:''});$('#ai-status').textContent='Saved to your planner.';}catch(e){$('#ai-status').textContent=e.message;}
  });
  dx.views.ai={draw(){}};
})();
