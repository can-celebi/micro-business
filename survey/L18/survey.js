// L18 opening survey (brief 09.12, B1): how familiar the class is with seven concepts of today's lecture. Tap answers only.
// From survey/L17/survey.js (signed 471a11ffeebe), cut to the seven items: anonymous, one record per device, poll "L18-s1"
// (submitText). Open for students from the start (Can 03.12: "survey should be open already, like should always be"), so no gate.
// The deck shows the results with survey-live.js (section data-poll="L18-s1").
(function () {
  const lik = (id, t, lo, hi) => ({ id, t, kind: 'lik', lo: lo || 'Not at all', hi: hi || 'Very comfortable' });
  const PG = { title: 'Before We Start', sub: 'Anonymous · about 1 minute · Microeconomics · Lecture 18', items: [
    { head: 'How familiar are you with these concepts?' },
    lik('f-vi', 'the value of information', 'Not at all', 'Very familiar'),
    lik('f-ai', 'asymmetric information', 'Not at all', 'Very familiar'),
    lik('f-as', 'adverse selection', 'Not at all', 'Very familiar'),
    lik('f-ml', 'the market for lemons', 'Not at all', 'Very familiar'),
    lik('f-sd', 'statistical discrimination', 'Not at all', 'Very familiar'),
    lik('f-mh', 'moral hazard', 'Not at all', 'Very familiar'),
    lik('f-dd', 'deductibles and partial insurance', 'Not at all', 'Very familiar')
  ] };
  const POLL = 'L18-s1', ans = {};
  const app = document.getElementById('app');
  const P = window.MicroPoll;
  const $ = id => document.getElementById(id);

  // the lecturer's device: how many answered (the results are on the deck's next slide)
  async function teacher() {
    app.innerHTML = '<h1>' + PG.title + ' · lecturer</h1><p class="s">open for students</p><div class="opts"><button class="opt" id="rf" type="button">Refresh</button></div><div id="res" class="msg"></div>';
    async function refresh() {
      $('res').textContent = 'loading…';
      try { const r = await P.textResults(POLL).catch(() => []); const n = new Set((r || []).filter(x => x.poll === POLL).map(x => x.client)).size; $('res').innerHTML = '<b>' + n + ' answered</b> <span class="s">· the results are on the next slide</span>'; }
      catch (e) { $('res').textContent = 'could not load: tap Refresh again'; }
    }
    $('rf').onclick = refresh; refresh();
  }
  function buildSurvey() {
    app.innerHTML = '<h1>' + PG.title + '</h1><p class="s">' + PG.sub + '</p><div id="f"></div><button class="go" id="go" type="button">Submit</button><div class="msg" id="msg"></div>';
    const f = document.getElementById('f');
    const pick = (box, b) => box.querySelectorAll('.opt').forEach(x => x.classList.toggle('on', x === b));
    PG.items.forEach(q => {
      if (q.head) { f.insertAdjacentHTML('beforeend', '<h2>' + q.head + '</h2>'); return; }
      const d = document.createElement('div'); d.className = 'q likert'; d.id = 'q-' + q.id;
      d.innerHTML = '<div class="t">' + q.t + '</div>';
      const box = document.createElement('div'); box.className = 'opts';
      ['1', '2', '3', '4', '5'].forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.textContent = c; b.onclick = () => { ans[q.id] = c; pick(box, b); d.classList.remove('missing'); }; box.appendChild(b); });
      d.appendChild(box);
      d.insertAdjacentHTML('beforeend', '<div class="scale"><span>1 · ' + q.lo + '</span><span>5 · ' + q.hi + '</span></div>');
      f.appendChild(d);
    });
    async function submit() {
      if (/[?&]preview\b/.test(location.search)) return;   // never sends in preview
      const msg = document.getElementById('msg'), missing = PG.items.filter(q => q.id && !ans[q.id]).map(q => q.id);
      document.querySelectorAll('.q').forEach(d => d.classList.remove('missing'));
      missing.forEach(id => { const d = document.getElementById('q-' + id); if (d) d.classList.add('missing'); });
      if (missing.length) { msg.textContent = 'Please answer every question (' + missing.length + ' missing, marked in red).'; return; }
      const go = document.getElementById('go'); if (go.disabled) return; go.disabled = true;   // no double records from a double tap
      msg.textContent = 'Saving…';
      try {
        await P.submitText(POLL, { answers: ans, comments: {} }, n => msg.textContent = 'Busy, retrying ' + n + '…');
        msg.innerHTML = 'Thank you, your answers have been saved.<br><a href="../../../lectures/L18/index.html" target="_top">Back to the slides</a>';
        go.style.display = 'none';
      } catch (e) { msg.textContent = 'Not saved (are you offline?). Please try again.'; go.disabled = false; }
    }
    document.getElementById('go').onclick = submit;
  }
  // ?preview: the full questions, nothing is ever sent. Wins over teacher mode.
  const PREVIEW = /[?&]preview\b/.test(location.search);
  if (PREVIEW) { buildSurvey(); const go = document.getElementById('go'); go.disabled = true; go.onclick = null; go.style.opacity = '.5'; go.style.cursor = 'default'; document.getElementById('msg').textContent = 'Preview: nothing is sent.'; }
  else if (P && P.teacher) teacher();
  else buildSurvey();
})();
