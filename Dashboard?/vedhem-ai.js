// Dashboard section: Vedhem AI (UI only; connect your AI backend in the send handler below)
(window.vedhemViews = window.vedhemViews || []).push({
  id: 'vedhem-ai',
  title: 'Vedhem AI',
  html: `
    <h2>Vedhem AI</h2>
    <p class="db-sub">Ask for captions, hooks, post ideas or a content plan.</p>
    <div class="dx-ai">
      <div class="dx-chips" id="ai-chips">
        <button type="button">Write 5 hooks for a product launch</button>
        <button type="button">Plan a week of LinkedIn posts</button>
        <button type="button">Rewrite my caption to be shorter</button>
      </div>
      <textarea id="ai-in" aria-label="Your prompt" placeholder="What would you like to create?"></textarea>
      <div><button class="btn" id="ai-send" type="button">Generate</button></div>
      <section class="db-card" aria-live="polite"><h3>Result</h3><p class="dx-reply db-sub" id="ai-out">Your result will appear here.</p></section>
    </div>`,
  init() {
    const $ = s => document.querySelector(s), box = $('#ai-in'), out = $('#ai-out');
    $('#ai-chips').addEventListener('click', e => { if (e.target.closest('button')) { box.value = e.target.textContent; box.focus(); } });
    $('#ai-send').addEventListener('click', () => {
      if (!box.value.trim()) { box.focus(); return; }
      // TODO: call your AI backend here and write the answer into `out`.
      out.textContent = 'Vedhem AI is not connected yet. Your prompt was: ' + box.value.trim();
    });
  }
});
