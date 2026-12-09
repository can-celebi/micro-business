// L18 opening survey (brief 09.12, B1; Can R6-3): how familiar the class is with six concepts of today's lecture, then five
// questions in Can's words (schedule, day trading, live-answer software). Tap answers only.
// From survey/L17/survey.js (signed 471a11ffeebe): anonymous, one record per device, poll "L18-s1" (submitText; the answers are
// one object keyed by item id, no packed code). Open for students from the start (Can 03.12), so no gate.
// The deck shows the results with survey-live.js (section data-poll="L18-s1"); ?results shows items 7–11 on the lecturer's device.
(function () {
  const lik = (id, t, lo, hi, mid) => ({ id, t, kind: 'lik', lo: lo || 'Not at all', hi: hi || 'Very comfortable', mid });
  const one = (id, t, o) => ({ id, t, kind: 'one', o });
  const YN = [['y', 'Yes'], ['n', 'No']];
  const PG = { title: 'Before We Start', sub: 'Anonymous · about 2 minutes · Microeconomics · Lecture 18', items: [
    { head: 'How familiar are you with these concepts?' },
    lik('f-vi', 'the value of information', 'Not at all', 'Very familiar'),
    lik('f-ai', 'asymmetric information', 'Not at all', 'Very familiar'),
    lik('f-as', 'adverse selection', 'Not at all', 'Very familiar'),
    lik('f-ml', 'the market for lemons', 'Not at all', 'Very familiar'),
    lik('f-sd', 'statistical discrimination', 'Not at all', 'Very familiar'),
    lik('f-mh', 'moral hazard', 'Not at all', 'Very familiar'),
    // Can R6-3 (09.12): five more questions, his wording; new keys after the six
    { head: 'The schedule' },
    lik('sch', 'Next week\'s two classes (16 and 17 December) are cancelled, and we have class on 7 January. How happy are you with this decision?', 'Not happy at all', 'Very happy', 'Neutral'),
    { head: 'Anonymous: no name is stored' },
    one('dt-me', 'Do you day trade while you are in class?', YN),
    one('dt-any', 'Do you know anyone who day trades during class from their laptop?', YN),
    one('ai-me', 'Do you use software that listens to the lecture and gives you answers and explanations live?', YN),
    one('ai-any', 'Do you know anyone who uses such software?', YN)
  ] };
  const POLL = 'L18-s1', ans = {};
  const app = document.getElementById('app');
  const P = window.MicroPoll;
  const $ = id => document.getElementById(id);

  // the lecturer's device: says plainly that the survey is open (Can 09.12: the old "open for students" line was not clear enough),
  // why this page shows instead of the questions, a link to the questions in ?preview (nothing is sent), and how many answered.
  // The results are on the deck's "your answers" slide and on ?results.
  async function teacher() {
    app.innerHTML = '<p style="font-size:1.5rem;font-weight:700;line-height:1.3;margin:0 0 .6rem">The survey is open. Students can answer now; nothing needs to be clicked.</p>' +
      '<p class="s">You see this page, and not the questions, because this browser is in teacher mode.</p>' +
      '<p><a href="?preview">See the questions as the students see them</a> <span class="s">(nothing is sent)</span></p>' +
      '<div class="opts"><button class="opt" id="rf" type="button">Refresh the number of answers</button></div><div id="res" class="msg"></div>';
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
      const d = document.createElement('div'); d.className = 'q' + (q.kind === 'lik' ? ' likert' : ''); d.id = 'q-' + q.id;
      d.innerHTML = '<div class="t">' + q.t + '</div>';
      const box = document.createElement('div'); box.className = 'opts';
      const opts = q.kind === 'lik' ? ['1', '2', '3', '4', '5'].map(v => [v, v]) : q.o;
      opts.forEach(([c, l]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.textContent = l; b.onclick = () => { ans[q.id] = c; pick(box, b); d.classList.remove('missing'); }; box.appendChild(b); });
      d.appendChild(box);
      if (q.kind === 'lik') d.insertAdjacentHTML('beforeend', '<div class="scale"><span>1 · ' + q.lo + '</span>' + (q.mid ? '<span>3 · ' + q.mid + '</span>' : '') + '<span>5 · ' + q.hi + '</span></div>');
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
  // ?results (Can R6-3, as L17's): items 7–11 as bars (1–5 as five bars, yes/no as two). Only the lecturer's device reads the
  // records (one shared token, as survey-live.js); others see a note. The six familiarity items are on the deck's results slide.
  async function results() {
    app.innerHTML = '<h1>' + PG.title + ' · results</h1><p class="s" id="rn">loading…</p><div id="res"></div><button class="opt" id="rf" type="button">Refresh</button>';
    if (!(P && P.teacher)) { $('rn').textContent = 'The results are shown on the lecturer\'s screen.'; $('rf').style.display = 'none'; return; }
    const Q = PG.items.filter(q => ['sch', 'dt-me', 'dt-any', 'ai-me', 'ai-any'].includes(q.id))
      .map(q => q.kind === 'lik' ? { ...q, o: [['1', '1 · ' + q.lo], ['2', '2'], ['3', '3 · ' + q.mid], ['4', '4'], ['5', '5 · ' + q.hi]] } : q);
    async function load() {
      $('rn').textContent = 'loading…';
      try {
        const A = (await P.textResults(POLL + '/')).filter(r => r.poll === POLL).map(r => r.answers || {});
        $('rn').textContent = 'n = ' + A.length + ' · ' + new Date().toLocaleTimeString();
        $('res').innerHTML = Q.map(q => { const n = A.filter(a => a[q.id]).length;
          return '<h2>' + q.t + '</h2>' + q.o.map(([c, l]) => { const k = A.filter(a => a[q.id] === c).length, p = n ? Math.round(100 * k / n) : 0;
            return '<div class="rrow"><span class="rl">' + l + '</span><span class="rt"><span class="rf" style="width:' + p + '%"></span></span><span class="rn">' + k + ' · ' + p + '%</span></div>'; }).join('') +
            '<p class="s">' + n + ' answered this question</p>'; }).join('');
      } catch (e) { $('rn').textContent = 'could not load: tap Refresh again'; }
    }
    $('rf').onclick = load; load();
  }
  // ?preview: the full questions, nothing is ever sent. Wins over teacher mode.
  const PREVIEW = /[?&]preview\b/.test(location.search);
  if (/[?&]results\b/.test(location.search)) results();
  else if (PREVIEW) { buildSurvey(); const go = document.getElementById('go'); go.disabled = true; go.onclick = null; go.style.opacity = '.5'; go.style.cursor = 'default'; document.getElementById('msg').textContent = 'Preview: nothing is sent.'; }
  else if (P && P.teacher) teacher();
  else buildSurvey();
})();
