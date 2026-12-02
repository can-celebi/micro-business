// L16 opening survey (Can 02.12, Comment 1; Celebi's brief N1): problem set 5, comfort now with the CE, the risk premium and a
// violation of independence, and how much they know about five insurance and paradox concepts. Tap answers only.
// The engine of survey/L12/survey.js (s1), cut to what this page needs: anonymous, one record per device, poll "L16-s1" (submitText),
// the same gate and board code as L10/L12's s1 (quiz 1). The deck shows the results with survey-live.js (section data-poll="L16-s1").
// The Allais + Ellsberg game stays its own page (survey/L16/index.html, /S16).
(function () {
  const lik = (id, t, lo, hi) => ({ id, t, kind: 'lik', lo: lo || 'Not at all', hi: hi || 'Very comfortable' });
  const one = (id, t, o) => ({ id, t, kind: 'one', o });
  const PG = { title: 'Before We Start', sub: 'Anonymous · about 2 minutes · Microeconomics · Lecture 16', items: [
    { head: 'Problem Set 5' },
    lik('ps-d', 'How hard was Problem Set 5?', 'Very easy', 'Very hard'),
    lik('ps-q', 'How clear were its questions?', 'Not clear at all', 'Very clear'),
    one('ps-l', 'Its length was…', [['s', 'Too short'], ['r', 'About right'], ['l', 'Too long']]),
    { head: 'How comfortable are you now with' },
    lik('c-ce', 'the certainty equivalent?'),
    lik('c-rp', 'the risk premium?'),
    lik('c-ind', 'a violation of independence in expected utility theory?'),
    // Can 02.12 16:31: one question, three concepts in this order, no Allais/Ellsberg; the house 1–5 scale. New keys (f-…), so the
    // earlier k-… answers of the first version are never read as these.
    { head: 'How familiar are you with these concepts?' },
    lik('f-ex', 'expected loss', 'Not at all', 'Very familiar'),
    lik('f-fi', 'fair insurance', 'Not at all', 'Very familiar'),
    lik('f-ip', 'insurance premium', 'Not at all', 'Very familiar')
  ] };
  const POLL = 'L16-s1', ans = {};
  const app = document.getElementById('app');

  // ---------- the gate (Can, 29.10: surveys closed until the lecturer opens them) ----------
  // As L12's s1: open/close tags from the teacher code on the lecturer's device with the L06 salt of quiz 1, so Can's board code
  // for quiz 1 also opens this survey. A valid 'closed' wins. Gate poll: L16-gate-s1.
  const GATE_CHECK = { open: 'c1adb4e2fc1bb14cc6fb655548af8b6add7e529765a0b8691594bcf978e1c85a', closed: 'ac14ca852cc74f21d84829e01f3ebcef5c0816553e5bff5b37e9a5852f6a8221' };
  const BOARD = 'e0bc31c0f8e0c165692593335439f23a8e571b0e23ac01510ebb4e0c725bf0de';
  const P = window.MicroPoll, SALT = 'L06-', GQ = 'q1', GATE = 'L16-gate-s1', BKEY = 'micro-l16-board-s1';
  const $ = id => document.getElementById(id);
  async function sha(x) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, SS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  async function gateState() {
    const r = await P.results(GATE); let open = false, closed = false;
    for (const x of r.responses) {
      const mm = /^(open|closed)-([0-9a-f]{8})$/.exec(String(x.value));
      if (mm && await sha('micro-gate-check:' + mm[2]) === GATE_CHECK[mm[1]]) { if (mm[1] === 'open') open = true; else closed = true; }
    }
    return closed ? 'closed' : open ? 'open' : 'locked';
  }
  let lastCheck = 0, built = false;
  function waiting(msg) {
    app.innerHTML = '<h1>' + PG.title + '</h1><p class="s">' + PG.sub + '</p><div class="q"><p><b>This survey is not open yet.</b> The lecturer will open it in class.</p><p class="s">' + (msg || '') + '</p>' +
      '<button class="go" id="chk" type="button">Check again</button><p class="s" style="margin-top:1.2rem">Code on the board? <input id="code" inputmode="numeric" maxlength="4" size="5"> <button class="opt" id="codego" type="button">open</button></p></div>';
    $('chk').onclick = () => check(true);
    $('codego').onclick = async () => { if (await sha('micro-board:' + $('code').value.trim() + ':' + SALT + GQ) === BOARD) { SS(BKEY, '1'); buildSurvey(); } else $('code').value = ''; };
  }
  async function check(manual) {
    if (built) return;
    if (LS(BKEY) === '1') return buildSurvey();
    const now = Date.now();
    if (now - lastCheck < 10000) { if (manual) { const x = document.querySelector('.q .s'); if (x) x.textContent = 'Checked a few seconds ago. Please try again in a moment.'; } return; }
    lastCheck = now;
    try { const st = await gateState(); if (st === 'open') buildSurvey(); else waiting(st === 'closed' ? 'This survey is closed.' : 'Checked just now: still closed.'); }
    catch (e) { waiting('Could not check (are you offline?). Please try again.'); }
  }
  async function teacher() {
    const code = LS('micro-teacher-code') || '';
    const tag = async v => (await sha('micro-gate:' + code.trim() + ':' + SALT + GQ + ':' + v)).slice(0, 8);
    app.innerHTML = '<h1>' + PG.title + ' · lecturer</h1><p class="s">state: <b id="st">…</b></p>' +
      '<div class="opts"><button class="go" id="op" type="button">Open</button> <button class="opt" id="cl" type="button">Close</button> <button class="opt" id="rf" type="button">Refresh</button></div><div id="res" class="msg"></div>';
    const setState = async v => { $('st').textContent = 'Saving…'; try { await P.submit(GATE, v + '-' + await tag(v)); $('st').textContent = v; } catch (e) { $('st').textContent = 'not saved, tap again'; } };
    $('op').onclick = () => setState('open');
    $('cl').onclick = () => { if ($('cl').dataset.sure) setState('closed'); else { $('cl').dataset.sure = 1; $('st').textContent = 'tap Close again: closing is final for this survey'; } };
    async function refresh() {
      $('res').textContent = 'loading…';
      try { $('st').textContent = await gateState(); const r = await P.textResults(POLL).catch(() => []); const n = new Set((r || []).filter(x => x.poll === POLL).map(x => x.client)).size; $('res').innerHTML = '<b>' + n + ' answered</b> <span class="s">· the results are on the next slide</span>'; }
      catch (e) { $('res').textContent = 'could not load: tap Refresh again'; }
    }
    $('rf').onclick = refresh; refresh();
  }
  function buildSurvey() {
    built = true;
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
      if (q.kind === 'lik') d.insertAdjacentHTML('beforeend', '<div class="scale"><span>1 · ' + q.lo + '</span><span>5 · ' + q.hi + '</span></div>');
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
        msg.innerHTML = 'Thank you, your answers have been saved.<br><a href="../../../lectures/L16/index.html" target="_top">Back to the slides</a>';
        go.style.display = 'none';
      } catch (e) { msg.textContent = 'Not saved (are you offline?). Please try again.'; go.disabled = false; }
    }
    document.getElementById('go').onclick = submit;
  }
  // ?preview: the full questions without the gate, nothing is ever sent (no gate read, no submit). Wins over teacher mode.
  const PREVIEW = /[?&]preview\b/.test(location.search);
  if (PREVIEW) { buildSurvey(); const go = document.getElementById('go'); go.disabled = true; go.onclick = null; go.style.opacity = '.5'; go.style.cursor = 'default'; document.getElementById('msg').textContent = 'Preview: nothing is sent.'; }
  else if (P && P.teacher) teacher();
  else { waiting(''); check(false); window.addEventListener('focus', () => check(false)); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(false); }); }
})();
