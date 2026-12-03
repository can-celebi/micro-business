// Interactive pieces for the slides: live polls (stored as git refs in a GitHub data repo) and personalise-prompt boxes.
//
// Poll markup:
//   <div class="poll" data-poll="L01-c2-subscribe" data-type="choice" data-options="yes,no"></div>
//   <div class="poll" data-poll="L01-c3-resprice" data-type="number" data-unit="€" data-mark="20"></div>
//   <div class="poll" data-poll="L02-ow-pc" data-type="text" data-max="300"></div>   (free text, e.g. own words)
//   <div class="poll" data-poll="L02-q" data-type="multi" data-options="a,b,c"></div>   (tap all that apply, then submit)
// Every choice/number poll gets a "no idea" button (data-noidea="off" to drop it).
// Results are open from the start for everyone (Can, 14.10: "why are we even hiding the results"; cfg.resultsFirst = false
// brings back the old rule: results only after your own answer). [refresh] reloads them; the lecturer screen reloads the
// poll on the current slide by itself every 5 s (one call, free when nothing changed: ETag → 304).
// In class / online (Can, 14.10): every answer is coloured by where its device signed in today (poll <LEC>-where).
// Prompt markup:
//   <details class="prompt"><summary>personalise</summary><pre>…prompt…</pre></details>
(function () {
  const cfg = window.MICRO_CONFIG || {};
  const GH = cfg.github || {};
  const TOKEN = (GH.tokenParts || []).length ? atob(GH.tokenParts.join('')) : '';
  // ?test in the URL writes to session "test" (for load tests and rehearsals)
  // a page served from this computer (a local preview) always writes to the test session, so previews never reach the
  // class data (Kemal, 08.10: Can's preview taps landed in ws26). ?live forces the real session on localhost.
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !/[?&]live\b/.test(location.search);
  const SESSION = /[?&]test\b/.test(location.search) || LOCAL ? 'test' : (cfg.session || 'default');
  // ?fresh (Kemal, 08.10): forget this device's remembered TEST answers, so a preview starts clean. Never the real session.
  if (SESSION === 'test' && /[?&]fresh\b/.test(location.search)) {
    try { Object.keys(localStorage).filter(k => k.indexOf('micro-voted-test-') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  }
  const NOIDEA = 'no idea';
  const API = 'https://api.github.com/repos/' + GH.owner + '/' + GH.repo;

  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  // teacher mode, same deck and same link for everyone: press T on the teacher's laptop (remembered on that
  // device, T again switches it off), or ?teacher in the URL. It adds class views: poll results without voting,
  // the class pulse inputs hidden, the question list.
  // ?teacher once (e.g. on the phone, no keyboard) switches it on for that device too
  // Teacher mode needs the teacher code: its SHA-256 must match cfg.teacherHash (the code itself is never in
  // the site). The device keeps the code, so it stays in teacher mode until T switches it off.
  function sha256hex(str) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const b = new TextEncoder().encode(str), l = b.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n);
    m.set(b); m[l] = 0x80; const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
    let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const w = new Uint32Array(64), r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + 4 * i);
      for (let i = 16; i < 64; i++) { const s0 = r(w[i-15],7) ^ r(w[i-15],18) ^ (w[i-15] >>> 3), s1 = r(w[i-2],17) ^ r(w[i-2],19) ^ (w[i-2] >>> 10); w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0; }
      let [a, bb, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (r(e,6) ^ r(e,11) ^ r(e,25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0, t2 = ((r(a,2) ^ r(a,13) ^ r(a,22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
      }
      h = h.map((x, i) => (x + [a, bb, c, d, e, f, g, hh][i]) >>> 0);
    }
    return h.map(x => x.toString(16).padStart(8, '0')).join('');
  }
  const checkCode = code => !!cfg.teacherHash && sha256hex('micro-teacher:' + String(code || '').trim()) === cfg.teacherHash;
  const TEACHER = checkCode(load('micro-teacher-code'));
  // ?fresh on the lecturer's device (Can, 14.10): forget this device's own remembered answers for this lecture, so a
  // preview before class doesn't show up on the projector. Only this browser's marks; nothing stored is deleted.
  if (TEACHER && /[?&]fresh\b/.test(location.search)) {
    const lec = document.body && document.body.dataset.lecture;
    try { if (lec) Object.keys(localStorage).filter(k => k.indexOf('micro-voted-' + SESSION + '-' + lec + '-') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  }
  let CID = load('micro-cid');
  if (!CID) {
    CID = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    store('micro-cid', CID);
  }

  // Each answer is stored as its own git ref (a branch name) in the data repo:
  //   refs/heads/v/<session>/<poll>/<ts>--<client>--<value>
  // Separate refs never conflict (one shared file would, with ~90 people voting at
  // once), and results are a single API call. tools/export_polls.py turns them into JSON files.
  const safe = v => String(v).replace(/[^A-Za-z0-9.-]/g, '_').replace(/\.+$/, '').slice(0, 40);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const headers = () => ({ 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json' });
  let headSha = null;
  // GET with ETag: an unchanged answer list comes back as 304, which costs nothing from the class's 5,000 calls an hour
  const ETAGS = {};
  async function getJSON(url) {
    const h = headers(), c = ETAGS[url];
    if (c) h['If-None-Match'] = c.etag;
    const r = await fetch(url, { headers: h, cache: 'no-store' });
    if (r.status === 304 && c) return c.data;
    const data = await r.json(), e = r.headers.get('ETag');
    if (r.ok && e) ETAGS[url] = { etag: e, data: data };
    return data;
  }
  // where each device is today (sign-in: poll <LEC>-where, latest tap): {client: 'in_class' | 'at_home'}; 4 s cache (ETag makes repeats free)
  const WHERE = {};
  async function whereMap(lec) {
    if (!TOKEN || !lec) return {};
    const w = WHERE[lec];
    if (w && Date.now() - w.at < 4000) return w.map;
    const prefix = 'refs/heads/v/' + SESSION + '/' + lec + '-where/';
    const refs = await getJSON(API + '/git/matching-refs/heads/v/' + SESSION + '/' + lec + '-where/');
    const latest = {};
    (Array.isArray(refs) ? refs : []).forEach(x => {
      const parts = x.ref.slice(prefix.length).split('--');
      if (parts.length < 3) return;
      const ts = Number(parts[0]);
      if (!latest[parts[1]] || latest[parts[1]].ts < ts) latest[parts[1]] = { ts: ts, v: parts.slice(2).join('--') };
    });
    const map = {};
    Object.keys(latest).forEach(k => map[k] = latest[k].v);
    WHERE[lec] = { at: Date.now(), map: map };
    return map;
  }
  const lecOf = poll => (/^(L\d\d)-/.exec(poll) || [])[1] || (document.body && document.body.dataset.lecture) || '';
  // in class / online / not signed in today (Can, 14.10)
  const WH = [['in_class', 'in class', 'wh-in'], ['at_home', 'online', 'wh-on'], ['', 'not signed in', 'wh-un']];
  const whKey = (map, client) => map[client] === 'in_class' || map[client] === 'at_home' ? map[client] : '';

  async function baseSha() {
    if (headSha) return headSha;
    const r = await fetch(API + '/git/ref/heads/' + (GH.branch || 'main'), { headers: headers(), cache: 'no-store' });
    headSha = (await r.json()).object.sha;
    return headSha;
  }

  async function submit(poll, value, onRetry) {
    const ts = Date.now();
    if (!TOKEN) {
      const all = JSON.parse(load('micro-poll-' + poll) || '{}');
      all[CID] = { value: value, time: new Date(ts).toISOString() };
      store('micro-poll-' + poll, JSON.stringify(all));
      return;
    }
    const ref = 'refs/heads/v/' + SESSION + '/' + poll + '/' + ts + '--' + CID + '--' + safe(value);
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        const r = await fetch(API + '/git/refs', {
          method: 'POST', headers: headers(),
          body: JSON.stringify({ ref: ref, sha: await baseSha() })
        });
        if (r.status === 201) return;
        // under load GitHub can answer 422 without creating the ref: check before trusting it
        if (r.status === 422) {
          const g = await fetch(API + '/git/' + ref, { headers: headers(), cache: 'no-store' });
          if (g.status === 200) return;
        }
        const ra = r.headers.get('retry-after');
        if (ra) await sleep(1000 * Number(ra));
      } catch (e) { /* network hiccup: retry */ }
      if (onRetry) onRetry(attempt + 1);
      await sleep(Math.min(30000, 800 * 2 ** attempt) * (0.5 + Math.random()));
    }
    throw new Error('could not save');
  }

  // Free text (own-words answers, survey comments): one git blob per answer + one tag ref pointing to it:
  //   refs/tags/t/<session>/<poll>/<ts>--<client>
  // Two API calls, no write conflicts, any length / any characters. tools/export_text.py exports them.
  async function submitText(poll, payload, onRetry) {
    const ts = Date.now();
    const content = JSON.stringify(Object.assign({ poll: poll, ts: ts, client: CID }, payload));
    if (!TOKEN) { store('micro-text-' + poll + '-' + ts, content); return; }
    const ref = 'refs/tags/t/' + SESSION + '/' + poll + '/' + ts + '--' + CID;
    let blob = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        if (!blob) {
          const b = await fetch(API + '/git/blobs', { method: 'POST', headers: headers(), body: JSON.stringify({ content: content, encoding: 'utf-8' }) });
          if (b.status === 201) blob = (await b.json()).sha;
        }
        if (blob) {
          const r = await fetch(API + '/git/refs', { method: 'POST', headers: headers(), body: JSON.stringify({ ref: ref, sha: blob }) });
          if (r.status === 201) return;
          if (r.status === 422) {
            const g = await fetch(API + '/git/' + ref, { headers: headers(), cache: 'no-store' });
            if (g.status === 200) return;
          }
        }
      } catch (e) { /* retry */ }
      if (onRetry) onRetry(attempt + 1);
      await sleep(Math.min(30000, 800 * 2 ** attempt) * (0.5 + Math.random()));
    }
    throw new Error('could not save');
  }

  // count only (texts are read by the teacher page / export script, not shown on slides)
  async function textCount(poll) {
    if (!TOKEN) return { n: 0 };
    const refs = await getJSON(API + '/git/matching-refs/tags/t/' + SESSION + '/' + poll + '/');
    const clients = new Set((Array.isArray(refs) ? refs : []).map(x => x.ref.split('--').pop()));
    return { n: clients.size, clients: [...clients] };
  }

  // all latest texts of polls starting with prefix (teacher page): [{poll, client, ts, text, skipped, ...}]
  async function textResults(prefix) {
    const r = await fetch(API + '/git/matching-refs/tags/t/' + SESSION + '/' + prefix, { headers: headers(), cache: 'no-store' });
    const refs = await r.json();
    const latest = {};
    (Array.isArray(refs) ? refs : []).forEach(x => {
      const rest = x.ref.slice(('refs/tags/t/' + SESSION + '/').length);
      const cut = rest.lastIndexOf('/'), poll = rest.slice(0, cut), parts = rest.slice(cut + 1).split('--');
      const key = poll + '|' + parts[1], ts = Number(parts[0]);
      if (!latest[key] || latest[key].ts < ts) latest[key] = { poll: poll, ts: ts, sha: x.object.sha };
    });
    const list = Object.values(latest), out = [];
    for (let i = 0; i < list.length; i += 8) {
      const chunk = await Promise.all(list.slice(i, i + 8).map(async it => {
        try {
          const b = await fetch(API + '/git/blobs/' + it.sha, { headers: headers(), cache: 'force-cache' });
          const j = await b.json();
          const txt = new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, '')), c => c.charCodeAt(0)));
          return JSON.parse(txt);
        } catch (e) { return { poll: it.poll, ts: it.ts, text: '(could not read)' }; }
      }));
      out.push(...chunk);
    }
    return out;
  }

  // class window of a lecture: [start, end] in ms (18:30–20:00 Vienna time on its date, config.js), or null if unknown
  function classWindow(lec) {
    // the test session has no class window (Can, 08.10: "for now we are testing it so please show me"): every tap counts
    if (SESSION === 'test') return null;
    const day = (cfg.lectures || {})[lec], tt = cfg.classTime || ['18:30', '20:00'];
    if (!day) return null;
    const vienna = (hhmm) => {
      const [y, mo, d] = day.split('-').map(Number), [h, mi] = hhmm.split(':').map(Number);
      const guess = Date.UTC(y, mo - 1, d, h, mi);
      // Vienna's offset from UTC at that moment (CET +1 / CEST +2), whatever the device's own time zone is
      const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vienna', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(new Date(guess)).forEach(x => p[x.type] = Number(x.value));
      return guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess);
    };
    return [vienna(tt[0]), vienna(tt[1])];
  }
  // no delete function on purpose (Can, 08.10): stored answers are never removed; the chat hides with a mark instead
  // try a teacher code: right → remembered on this device
  function teacherLogin(code) { if (!checkCode(code)) return false; store('micro-teacher-code', String(code).trim()); return true; }
  function teacherLogout() { store('micro-teacher-code', ''); }

  // raw text refs under a prefix (no blob downloads): [{poll, ts, client, sha}]
  async function tagRefs(prefix) {
    const base = 'refs/tags/t/' + SESSION + '/';
    const r = await fetch(API + '/git/matching-refs/tags/t/' + SESSION + '/' + prefix, { headers: headers(), cache: 'no-store' });
    const refs = await r.json();
    return (Array.isArray(refs) ? refs : []).map(x => {
      const rest = x.ref.slice(base.length), cut = rest.lastIndexOf('/'), parts = rest.slice(cut + 1).split('--');
      return { poll: rest.slice(0, cut), ts: Number(parts[0]), client: parts[1], sha: x.object.sha };
    });
  }
  // one stored text (JSON), cached on this device so each message is downloaded once
  async function blob(sha) {
    const k = 'micro-blob-' + sha, c = load(k);
    if (c) { try { return JSON.parse(c); } catch (e) {} }
    const b = await fetch(API + '/git/blobs/' + sha, { headers: headers(), cache: 'force-cache' });
    const j = await b.json();
    const txt = new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, '')), ch => ch.charCodeAt(0)));
    store(k, txt);
    return JSON.parse(txt);
  }

  // every answer (not only the latest per person) of polls starting with prefix: {poll: [{client, ts, value}]}
  async function allAnswers(prefix) {
    const base = 'refs/heads/v/' + SESSION + '/';
    const r = await fetch(API + '/git/matching-refs/heads/v/' + SESSION + '/' + prefix, { headers: headers(), cache: 'no-store' });
    const refs = await r.json(), by = {};
    (Array.isArray(refs) ? refs : []).forEach(x => {
      const rest = x.ref.slice(base.length), cut = rest.lastIndexOf('/');
      const poll = rest.slice(0, cut), parts = rest.slice(cut + 1).split('--');
      if (parts.length < 3) return;
      const raw = parts.slice(2).join('--');
      (by[poll] = by[poll] || []).push({ client: parts[1], ts: Number(parts[0]), value: raw !== '' && isFinite(Number(raw)) ? Number(raw) : raw });
    });
    return by;
  }

  // all choice/number answers of polls starting with prefix (teacher page): {poll: [{client, ts, value}]}
  async function allResults(prefix) {
    const base = 'refs/heads/v/' + SESSION + '/';
    const r = await fetch(API + '/git/matching-refs/heads/v/' + SESSION + '/' + prefix, { headers: headers(), cache: 'no-store' });
    const refs = await r.json();
    const latest = {};
    (Array.isArray(refs) ? refs : []).forEach(x => {
      const rest = x.ref.slice(base.length), cut = rest.lastIndexOf('/');
      const poll = rest.slice(0, cut), parts = rest.slice(cut + 1).split('--');
      if (parts.length < 3) return;
      const ts = Number(parts[0]), client = parts[1], raw = parts.slice(2).join('--');
      const value = raw !== '' && isFinite(Number(raw)) ? Number(raw) : raw;
      if (preClass(poll, ts)) return;
      const k = poll + '|' + client;
      if (!latest[k] || latest[k].ts < ts) latest[k] = { poll: poll, client: client, ts: ts, value: value };
    });
    const by = {};
    Object.values(latest).forEach(x => (by[x.poll] = by[x.poll] || []).push(x));
    return by;
  }

  // slide polls count from 30 minutes before their class on (config.js dates): earlier taps are previews
  // (Kemal, 08.10). Nothing is deleted; the exports still have every answer.
  function preClass(poll, ts) {
    const m = /^(L\d\d)-/.exec(poll), w = m && classWindow(m[1]);
    return !!w && ts < w[0] - 30 * 60000;
  }
  // ?demo (Celebi 26.11): every poll's results with made-up answers (31 per poll), on any device, without the teacher
  // code and without any API call; nothing is saved. For checking how results look.
  const DEMO_Q = /[?&]demo\b/.test(location.search), DEMO_NODES = {};
  function demoData(poll) {
    const node = DEMO_NODES[poll], ds = (node && node.dataset) || {}, type = ds.type || 'choice', v = [];
    if (type === 'number' || type === 'slider') {
      const mn = Number(ds.min || 0), mx = Number(ds.max || 100), st = Number(ds.step || 1) || 1, span = Math.round((mx - mn) / st);
      for (let k = 0; k < 31; k++) v.push(mn + st * Math.round(span * (0.15 + 0.7 * ((k * 37) % 31) / 31)));
    } else {
      const o = (ds.options || 'a,b,c').split(',').map(x => safe(x.trim())).filter(Boolean);
      for (let k = 0; k < 31; k++) v.push(o[(k * k + 3) % o.length]);
    }
    return { poll: poll, mode: 'demo', n: v.length, responses: v.map((x, i) => ({ value: x, client: 'demo' + i, time: '' })) };
  }
  async function results(poll) {
    if (DEMO_Q) return demoData(poll);
    if (!TOKEN) {
      const all = JSON.parse(load('micro-poll-' + poll) || '{}');
      const responses = Object.values(all);
      return { poll: poll, mode: 'local demo (no token)', n: responses.length, responses: responses };
    }
    const prefix = 'refs/heads/v/' + SESSION + '/' + poll + '/';
    const refs = await getJSON(API + '/git/matching-refs/heads/v/' + SESSION + '/' + poll + '/');
    const latest = {};
    (Array.isArray(refs) ? refs : []).forEach(x => {
      const parts = x.ref.slice(prefix.length).split('--');
      if (parts.length < 3) return;
      const ts = Number(parts[0]), client = parts[1], raw = parts.slice(2).join('--');
      const value = raw !== '' && isFinite(Number(raw)) ? Number(raw) : raw;
      if (preClass(poll, ts)) return;
      if (!latest[client] || latest[client].ts < ts) latest[client] = { ts: ts, value: value };
    });
    const responses = Object.keys(latest).map(c => ({ value: latest[c].value, time: new Date(latest[c].ts).toISOString(), client: c }));
    return { poll: poll, session: SESSION, n: responses.length, responses: responses };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // the big lecturer result view (Can 26.11: "no numbers are present and cant read anythign"): opt-in per deck with
  // <body data-results="big">. Choice: "70% · 21" in bold; number/slider: a labelled histogram, n · median · mean and the
  // values themselves. Same data, same API calls. Without the flag nothing changes.
  const BIG = () => !!(document.body && document.body.dataset.results === 'big');
  // bar length = share of all answers (n); label "57% (32)" ("57% · 32" in the big view)
  // segs (optional): [[count, class], …] = the bar split by in class / online / not signed in
  function bar(label, value, total, cls, segs, ok) {
    const row = el('div', 'bar-row' + (ok ? ' correct' : ''));
    row.appendChild(el('span', 'bar-label', (ok ? '✓ ' : '') + label));
    const track = el('span', 'bar-track' + (segs ? ' split' : ''));
    const pct = total > 0 ? 100 * value / total : 0;
    if (segs) segs.forEach(([c, k]) => { if (!c) return; const f = el('span', 'bar-fill ' + k); f.style.width = (100 * c / total) + '%'; track.appendChild(f); });
    else { const fill = el('span', 'bar-fill ' + (cls || '')); fill.style.width = pct + '%'; track.appendChild(fill); }
    row.appendChild(track);
    row.appendChild(el('span', 'bar-n', Math.round(pct) + (BIG() ? '% · ' + value : '% (' + value + ')')));
    return row;
  }

  // "23 answered · ● 17 in class · ● 5 online · ● 1 not signed in" (Can, 14.10)
  function answeredLine(clients, wmap) {
    const d = el('div', 'answered');
    const c = { in_class: 0, at_home: 0, '': 0 };
    clients.forEach(k => c[whKey(wmap, k)]++);
    d.innerHTML = '<b>' + clients.length + ' answered</b>' + WH.filter(([k]) => c[k] || k !== '').map(([k, l, cls]) => ' · <span class="' + cls + '">● ' + c[k] + ' ' + l + '</span>').join('');
    return d;
  }
  // correct (Can, 14.10, via Filiz): data-correct = the right option's text; its bar gets ✓, but only on a device that
  // has answered (results are open from the start, so a ✓ before your own answer would give it away)
  function renderChoice(box, data, options, wmap, correct) {
    const counts = {}, segs = {};
    if (options.indexOf(NOIDEA) < 0 && data.responses.some(r => String(r.value) === safe(NOIDEA))) options = options.concat([NOIDEA]);
    options.forEach(o => { counts[o] = 0; segs[o] = { in_class: 0, at_home: 0, '': 0 }; });
    const used = [];
    data.responses.forEach(r => { const o = options.find(x => safe(x) === String(r.value)); if (o) { counts[o]++; segs[o][whKey(wmap, r.client)]++; used.push(r.client); } });
    const n = Object.values(counts).reduce((a, b) => a + b, 0);
    box.appendChild(answeredLine(used, wmap));
    options.forEach(o => box.appendChild(bar(o, counts[o], n, o === NOIDEA ? 'noidea' : '', WH.map(([k, , cls]) => [segs[o][k], cls]), correct != null && o === correct)));
  }

  // multi: each answer is a string of letters (A = 1st option, B = 2nd …); bar = share of respondents who ticked it
  function renderMulti(box, data, options, wmap) {
    const letters = 'ABCDEFGHIJ';
    const rows = data.responses.map(r => String(r.value)).filter(v => v !== safe(NOIDEA));
    const n = data.responses.length;
    box.appendChild(answeredLine(data.responses.map(r => r.client), wmap));
    options.forEach((o, i) => box.appendChild(bar(o, rows.filter(v => v.indexOf(letters[i]) >= 0).length, n)));
    const ni = data.responses.length - rows.length;
    box.appendChild(el('div', 'dim small-line', 'n = ' + n + ' · bars = share who ticked it' + (ni ? ' · no idea: ' + ni : '')));
  }

  // the big view of a number/slider poll: a histogram over the slider's range (data-min/data-max, else the answers' range),
  // one bin per step when that gives at most 13 bins (the bomb box: 0–12), else 10 equal bins; the count on each bar; then n · median · mean;
  // then every answer, sorted, as a chip
  function renderNumberBig(box, data, unit, mark, wmap, node) {
    box.appendChild(answeredLine(data.responses.map(r => r.client), wmap));
    const all = data.responses.map(r => Number(r.value)).filter(v => isFinite(v)).sort((a, b) => a - b);
    const noIdea = data.responses.filter(r => String(r.value) === safe(NOIDEA)).length;
    if (!all.length) { box.appendChild(el('div', 'big-stats', 'no answers yet' + (noIdea ? ' · no idea: ' + noIdea : ''))); return; }
    const ds = (node && node.dataset) || {}, fmtN = v => String(Math.round(v * 10) / 10);
    const fmt = v => /^[€$£]$/.test(unit) ? unit + fmtN(v) : fmtN(v) + unit;
    // expect forged answers (Utku 26.11: one 1e9 vote must not wreck the view): with a set range (data-min/max) the answers
    // outside it are left out and counted; without one, answers far from the median are left out and counted
    const setMin = ds.min !== undefined && isFinite(Number(ds.min)), setMax = ds.max !== undefined && isFinite(Number(ds.max));
    // no set range: keep the answers within 25 median absolute deviations of the median (robust also for a few answers)
    const midOf = xs => { const t = xs.slice().sort((a, b) => a - b), m = t.length; return m % 2 ? t[(m - 1) / 2] : (t[m / 2 - 1] + t[m / 2]) / 2; };
    const m0 = midOf(all), fence = 25 * (midOf(all.map(v => Math.abs(v - m0))) || Math.abs(m0) || 1), core = all.filter(v => Math.abs(v - m0) <= fence);
    let lo = setMin ? Number(ds.min) : core[0], hi = setMax ? Number(ds.max) : core[core.length - 1];
    if (hi < lo) hi = lo;
    const vals = all.filter(v => v >= lo && v <= hi), out = all.length - vals.length;
    const step = Number(ds.step), bins = [];
    if (hi === lo) bins.push({ a: lo, b: hi, lab: fmt(lo) });
    else if (step > 0 && (hi - lo) / step + 1 <= 13 && Number.isInteger(Math.round((hi - lo) / step * 1e6) / 1e6)) {
      for (let v = lo; v <= hi + 1e-9; v += step) bins.push({ a: v, b: v, lab: fmt(v) });
    } else {
      // round bin widths (1, 2, 5 × 10^k), about 10 bins; a set range (data-min/max) keeps its ends
      const raw = (hi - lo) / 10, e = Math.pow(10, Math.floor(Math.log10(raw))), w = [1, 2, 5, 10].map(m => m * e).find(x => x >= raw - 1e-9);
      if (ds.min === undefined) lo = Math.floor(lo / w) * w;
      const nb = Math.max(1, Math.ceil((hi - lo) / w - 1e-9));
      // whole-number answers in whole-number bins read "0–9", "10–19", …, the top bin "90–100" (Utku's note)
      const whole = Number.isInteger(w) && Number.isInteger(lo) && vals.every(v => Number.isInteger(v));
      for (let k = 0; k < nb; k++) {
        const a = lo + k * w, b = Math.min(hi, lo + (k + 1) * w), last = k === nb - 1;
        bins.push({ a, b, lab: whole ? fmtN(a) + '–' + fmtN(last ? b : b - 1) : fmtN(a) + '–' + fmtN(b) });
      }
    }
    const exact = bins.length && bins[0].a === bins[0].b;
    bins.forEach(bn => { bn.n = 0; });
    vals.forEach(v => {
      let k = 0;
      if (exact) bins.forEach((bn, j) => { if (Math.abs(v - bn.a) < Math.abs(v - bins[k].a)) k = j; });   // nearest step value
      else { k = bins.findIndex(bn => v < bn.b); if (k < 0) k = bins.length - 1; }                   // [a, b), the top bin closed
      bins[k].n++;
    });
    const top = Math.max(1, ...bins.map(bn => bn.n));
    // what the bars mean (Can 26.11: "no numbers ... what do they mean how many people in each bin"): a caption above,
    // a count on EVERY bar (0 in grey), an x-axis title (data-xlabel, else the unit), and the data-mark as a labelled line
    box.appendChild(el('div', 'big-cap', 'number of students per answer'));
    const hist = el('div', 'big-hist');
    bins.forEach(bn => {
      const c = el('div', 'big-col');
      c.appendChild(el('span', 'big-cnt' + (bn.n ? '' : ' zero'), String(bn.n)));
      const b = el('span', 'big-bar'); b.style.height = (100 * bn.n / top) + '%'; c.appendChild(b);
      c.appendChild(el('span', 'big-lab', bn.lab));
      hist.appendChild(c);
    });
    if (mark !== null && isFinite(mark) && bins.length) {
      let k = 0, frac = 0.5;
      if (exact) bins.forEach((bn, j) => { if (Math.abs(mark - bn.a) < Math.abs(mark - bins[k].a)) k = j; });
      else { k = bins.findIndex(bn => mark < bn.b); if (k < 0) k = bins.length - 1; frac = bins[k].b > bins[k].a ? Math.min(1, Math.max(0, (mark - bins[k].a) / (bins[k].b - bins[k].a))) : 0.5; }
      const m = el('div', 'big-mark'); m.style.left = (100 * (k + frac) / bins.length) + '%';
      m.appendChild(el('span', null, (ds.marklabel || 'risk neutral') + ' (' + fmt(mark) + ')'));
      hist.appendChild(m);
    }
    box.appendChild(hist);
    box.appendChild(el('div', 'big-xtitle', ds.xlabel || unit || ''));
    if (!vals.length) { box.appendChild(el('div', 'big-stats', 'no answers in range · ' + out + ' out of range')); return; }
    const n = vals.length, med = n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2, mean = vals.reduce((a, b) => a + b, 0) / n;
    let line = 'n = ' + n + ' student' + (n === 1 ? '' : 's') + ' · median ' + fmt(med) + ' · mean ' + fmt(mean);
    if (mark !== null) line += ' · ≥ ' + fmt(mark) + ': ' + vals.filter(v => v >= mark).length;
    if (noIdea) line += ' · no idea: ' + noIdea;
    if (out) line += ' · ' + out + (setMin || setMax ? ' out of range' : ' outside the chart');
    box.appendChild(el('div', 'big-stats', line));
    // the answers themselves, sorted, as chips: only up to 20 answers (more do not fit on a slide, Utku 26.11)
    if (vals.length && vals.length <= 20) {
      const chips = el('div', 'big-chips');
      vals.forEach(v => chips.appendChild(el('span', 'big-chip', fmt(v))));
      box.appendChild(chips);
    }
  }

  function renderNumber(box, data, unit, mark, wmap, node) {
    if (BIG()) return renderNumberBig(box, data, unit, mark, wmap, node);
    box.appendChild(answeredLine(data.responses.map(r => r.client), wmap));
    const vals = data.responses.map(r => Number(r.value)).filter(v => isFinite(v)).sort((a, b) => b - a);
    const noIdea = data.responses.filter(r => String(r.value) === safe(NOIDEA)).length;
    if (!vals.length) { box.appendChild(el('div', 'dim', 'no answers yet' + (noIdea ? ' · no idea: ' + noIdea : ''))); return; }
    const max = Math.max(...vals);
    const wrap = el('div', 'vbars');
    vals.forEach(v => {
      const b = el('span', 'vbar' + (mark !== null && v >= mark ? ' hit' : ''));
      b.style.height = (100 * v / max) + '%';
      b.title = unit + v;
      wrap.appendChild(b);
    });
    box.appendChild(wrap);
    const mid = vals[Math.floor((vals.length - 1) / 2)];
    let line = 'n = ' + vals.length + ' · median ' + unit + mid;
    if (mark !== null) line += ' · ≥ ' + unit + mark + ': ' + vals.filter(v => v >= mark).length;
    if (noIdea) line += ' · no idea: ' + noIdea;
    box.appendChild(el('div', 'dim small-line', line));
  }

  function initPoll(node) {
    const poll = node.dataset.poll;
    if (DEMO_Q && !DEMO_NODES[poll]) DEMO_NODES[poll] = node;
    const type = node.dataset.type || 'choice';
    const unit = node.dataset.unit || '';
    const mark = node.dataset.mark !== undefined ? Number(node.dataset.mark) : null;
    const options = (node.dataset.options || '').split(',').map(s => s.trim()).filter(Boolean);
    const withNoIdea = node.dataset.noidea !== 'off' && type !== 'text';
    let afterSave = () => {}, sliderVal = null, setSlider = null;

    const input = el('div', 'poll-input');
    const status = el('span', 'poll-status');

    if (type === 'number') {
      const f = el('input');
      f.type = 'number'; f.min = node.dataset.min || '0'; f.step = 'any';
      f.placeholder = unit || '#';
      const go = el('button', 'btn', 'submit');
      go.onclick = async () => {
        if (f.value === '' || !isFinite(Number(f.value))) { status.textContent = 'enter a number'; return; }
        status.textContent = '…';
        try { await submit(poll, Number(f.value), n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
        catch (e) { status.textContent = 'not saved (offline?)'; }
      };
      f.addEventListener('keydown', ev => { if (ev.key === 'Enter') go.click(); ev.stopPropagation(); });
      if (unit) input.appendChild(el('span', 'unit', unit));
      input.appendChild(f);
      input.appendChild(go);
      if (withNoIdea) {
        const ni = el('button', 'btn noidea', NOIDEA);
        ni.onclick = async () => {
          status.textContent = '…';
          try { await submit(poll, NOIDEA, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
          catch (e) { status.textContent = 'not saved (offline?)'; }
        };
        input.appendChild(ni);
      }
    } else if (type === 'slider') {
      // slider (Cevdet, 08.10): starts with no value (no thumb), so an untouched slider is never read as an answer;
      // [save] stores the number (same ref format as number polls). Students see no class results.
      const mn = Number(node.dataset.min || 0), mx = Number(node.dataset.max || 100), st = Number(node.dataset.step || 10);
      const f = el('input', 'slider untouched'); f.type = 'range'; f.min = mn; f.max = mx; f.step = st; f.value = mn;
      const shown = el('span', 'slider-val', '–'), go = el('button', 'btn', 'save');
      setSlider = v => { f.value = v; f.classList.remove('untouched'); shown.textContent = f.value + unit; sliderVal = Number(f.value); };
      f.oninput = () => setSlider(f.value);
      f.addEventListener('keydown', ev => ev.stopPropagation());
      node.setAttribute('data-prevent-swipe', '');
      go.onclick = async () => {
        if (sliderVal === null) { status.textContent = 'move the slider first'; return; }
        status.textContent = '…';
        try { await submit(poll, sliderVal, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
        catch (e) { status.textContent = 'not saved (offline?)'; }
      };
      input.appendChild(el('span', 'dim slider-end', mn + unit)); input.appendChild(f); input.appendChild(el('span', 'dim slider-end', mx + unit));
      input.appendChild(shown); input.appendChild(go);
    } else if (type === 'multi') {
      const letters = 'ABCDEFGHIJ', picked = new Set();
      options.forEach((o, i) => {
        const b = el('button', 'btn', o);
        b.onclick = () => { if (picked.has(i)) { picked.delete(i); b.classList.remove('chosen'); } else { picked.add(i); b.classList.add('chosen'); } };
        input.appendChild(b);
      });
      const go = el('button', 'btn go', 'submit');
      go.onclick = async () => {
        if (!picked.size) { status.textContent = 'tick at least one (or no idea)'; return; }
        const v = [...picked].sort((a, b) => a - b).map(i => letters[i]).join('');
        status.textContent = '…';
        try { await submit(poll, v, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
        catch (e) { status.textContent = 'not saved (offline?)'; }
      };
      input.appendChild(go);
      if (withNoIdea) {
        const ni = el('button', 'btn noidea', NOIDEA);
        ni.onclick = async () => {
          status.textContent = '…';
          try { await submit(poll, NOIDEA, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
          catch (e) { status.textContent = 'not saved (offline?)'; }
        };
        input.appendChild(ni);
      }
    } else if (type === 'text') {
      const max = Number(node.dataset.max || 300);
      const f = el('textarea'); f.maxLength = max; f.rows = 2; f.placeholder = 'in your own words…';
      const cnt = el('span', 'dim small-line', '0 / ' + max);
      f.oninput = () => cnt.textContent = f.value.length + ' / ' + max;
      f.addEventListener('keydown', ev => ev.stopPropagation());
      const go = el('button', 'btn', 'submit'), skip = el('button', 'btn ghost', 'skip');
      const send = async (payload) => {
        status.textContent = '…';
        try { await submitText(poll, payload, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
        catch (e) { status.textContent = 'not saved (offline?)'; }
      };
      go.onclick = () => { if (!f.value.trim()) { status.textContent = 'write something or skip'; return; } send({ text: f.value.trim(), skipped: false }); };
      skip.onclick = () => send({ text: '', skipped: true });
      input.appendChild(f); input.appendChild(cnt); input.appendChild(go); input.appendChild(skip);
    } else {
      options.forEach(o => {
        const b = el('button', 'btn', o);
        b.onclick = async () => {
          input.querySelectorAll('.btn').forEach(x => x.classList.remove('chosen'));
          b.classList.add('chosen');
          status.textContent = '…';
          try { await submit(poll, o, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
          catch (e) { status.textContent = 'not saved (offline?)'; }
        };
        input.appendChild(b);
      });
      if (withNoIdea && options.indexOf(NOIDEA) < 0) {
        const b = el('button', 'btn noidea', NOIDEA);
        b.onclick = async () => {
          input.querySelectorAll('.btn').forEach(x => x.classList.remove('chosen'));
          b.classList.add('chosen');
          status.textContent = '…';
          try { await submit(poll, NOIDEA, n => status.textContent = 'busy, retry ' + n + '…'); status.textContent = 'saved_'; afterSave(); }
          catch (e) { status.textContent = 'not saved (offline?)'; }
        };
        input.appendChild(b);
      }
    }
    input.appendChild(status);
    node.appendChild(input);

    // no [results] button for anyone (Can, 07.10): the only trigger is your own answer; then [refresh] appears.
    const controls = el('div', 'poll-controls');
    const show = el('button', 'btn ghost', 'results');
    const refresh = el('button', 'btn ghost', 'refresh');
    refresh.style.display = 'none';
    controls.appendChild(refresh);
    node.appendChild(controls);

    const out = el('div', 'poll-results');
    node.appendChild(out);

    // quiet = the lecturer screen's own 5-s reload: no "loading…" flicker, keep the old numbers if a call fails
    let busy = false;
    async function draw(quiet) {
      if (busy) return; busy = true;
      if (!quiet) { out.innerHTML = ''; out.appendChild(el('div', 'dim', 'loading…')); }
      try {
        const viz = el('div', 'viz');
        if (type === 'slider' && !TEACHER && !DEMO_Q) { out.innerHTML = ''; viz.appendChild(el('div', 'dim small-line', sliderVal === null ? '' : 'your answer: ' + sliderVal + unit + ' · saved')); out.appendChild(viz); busy = false; return; }
        const wmap = DEMO_Q ? {} : await whereMap(lecOf(poll)).catch(() => ({}));
        if (type === 'text') { const c = await textCount(poll); out.innerHTML = ''; viz.appendChild(answeredLine(c.clients || [], wmap)); viz.appendChild(el('div', 'dim small-line', 'the texts are read after class')); out.appendChild(viz); busy = false; return; }
        const data = await results(poll);
        out.innerHTML = '';
        if (type === 'number' || type === 'slider') renderNumber(viz, data, unit, mark, wmap, node);
        else if (type === 'multi') renderMulti(viz, data, options, wmap);
        else renderChoice(viz, data, withNoIdea && options.indexOf(NOIDEA) < 0 ? options.concat([NOIDEA]) : options, wmap, node.dataset.correct != null && load(VK) ? node.dataset.correct.trim() : null);
        out.appendChild(viz);
        if (TEACHER) {
          const raw = el('details', 'raw');
          raw.appendChild(el('summary', null, 'json'));
          raw.appendChild(el('pre', null, JSON.stringify(data, null, 2)));
          out.appendChild(raw);
        }
      } catch (e) {
        if (!quiet) { out.innerHTML = ''; out.appendChild(el('div', 'dim', 'could not load results')); }
      }
      busy = false;
    }
    show.onclick = () => {
      const open = out.classList.toggle('open');
      refresh.style.display = open ? '' : 'none';
      if (open) draw();
    };
    refresh.onclick = () => draw();
    // after your own answer: open the results once (no auto-update; [refresh] for new answers)
    // The choice is remembered on this device (micro-voted-<session>-<poll>), so after a reload or the next day
    // the results and the answer stay open without voting again (Can, 08.10).
    const VK = 'micro-voted-' + SESSION + '-' + poll;
    afterSave = () => {
      const c = input.querySelector('.btn.chosen');
      store(VK, type === 'choice' && c ? c.textContent : type === 'slider' ? String(sliderVal) : '1');
      out.classList.add('open'); refresh.style.display = type === 'slider' && !TEACHER ? 'none' : ''; draw(true);
      // tells the slide that this person has decided (the deck then shows its [show answer] button)
      node.dispatchEvent(new CustomEvent('micropoll:saved', { bubbles: true, detail: { poll: poll } }));
    };
    const prev = load(VK);
    if (prev) {
      input.querySelectorAll('.btn').forEach(b => { if (b.textContent === prev) b.classList.add('chosen'); });
      if (setSlider && isFinite(Number(prev))) setSlider(Number(prev));
      status.textContent = 'answered_';
      setTimeout(() => node.dispatchEvent(new CustomEvent('micropoll:saved', { bubbles: true, detail: { poll: poll, restored: true } })), 0);
    }
    const FIRST = cfg.resultsFirst !== false && type !== 'slider';
    if (prev || FIRST || TEACHER || DEMO_Q) {   // ?demo: every results box opens, as on the lecturer screen
      out.classList.add('open'); refresh.style.display = type === 'slider' && !TEACHER ? 'none' : '';
      // results are loaded only when the slide is on screen (one call, not one per poll at page load)
      const here = () => { const cur = window.Reveal && Reveal.getCurrentSlide && Reveal.getCurrentSlide(), sec = node.closest('section'); return !!(cur && sec && (cur === sec || cur.contains(node) || sec.contains(cur))); };
      let drawn = false;
      const drawIfHere = () => { if (drawn || !here()) return; drawn = true; draw(); };
      if (window.Reveal && Reveal.on) Reveal.on('slidechanged', () => { drawn = false; drawIfHere(); });
      // the deck may not be ready yet when polls are set up: check again until it is (max ~6 s)
      let tries = 0; const wait = () => { if (window.Reveal && Reveal.isReady && Reveal.isReady()) drawIfHere(); else if (tries++ < 20) setTimeout(wait, 300); }; wait();
      // the lecturer screen: the poll on screen reloads itself every 5 s, so the count goes up as people answer (Can, 14.10)
      if (TEACHER) setInterval(() => { if (!document.hidden && here()) draw(true); }, 5000);
    }
  }

  function initPrompt(d) {
    const pre = d.querySelector('pre');
    if (!pre || d.querySelector('.copy')) return;
    const b = el('button', 'btn ghost copy', 'copy');
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(pre.textContent.trim()); b.textContent = 'copied_'; }
      catch (e) { b.textContent = 'select + copy'; }
      setTimeout(() => b.textContent = 'copy', 1800);
    };
    d.appendChild(b);
  }

  // the new look (academic.css) can be switched off in class with ?theme=classic (back to console-light.css only)
  if (/[?&]theme=classic\b/.test(location.search)) document.querySelectorAll('link[href*="academic.css"]').forEach(l => { l.disabled = true; });

  window.MicroPoll = { whereMap: whereMap, teacher: TEACHER, submit: submit, results: results, submitText: submitText, textResults: textResults, allResults: allResults, allAnswers: allAnswers, tagRefs: tagRefs, blob: blob, classWindow: classWindow, teacherLogin: teacherLogin, teacherLogout: teacherLogout, safe: safe, hasToken: !!TOKEN, session: SESSION, cid: CID };

  function init() {
    // PDF export (?print-pdf): show answers, polls become plain text
    if (/print-pdf/.test(location.search)) {
      document.querySelectorAll('details.answer').forEach(d => d.open = true);
      return;
    }
    document.querySelectorAll('.poll').forEach(initPoll);
    document.querySelectorAll('details.prompt').forEach(initPrompt);
    // the lecturer's writing from class, for everyone, off until clicked (class-ink.js, Can 05.11); decks without an ink file show nothing
    const meCI = [...document.scripts].find(s => /assets\/js\/interactive\.js/.test(s.src));
    if (document.querySelector('.reveal') && meCI && !document.getElementById('class-ink-js')) {
      const s = document.createElement('script'); s.id = 'class-ink-js'; s.src = meCI.src.replace(/interactive\.js(\?.*)?$/, 'class-ink.js?v=20261105a'); document.body.appendChild(s);
    }
    // the lecturer's pen (ink.js, Can 29.10: "the drawing tool for the entire slides"): every deck, teacher mode only
    const LOCALINK = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && /[?&]ink\b/.test(location.search);
    const me = [...document.scripts].find(s => /assets\/js\/interactive\.js/.test(s.src));
    if (document.querySelector('.reveal') && (TEACHER || LOCALINK) && me && !document.getElementById('ink-js')) {
      const s = document.createElement('script'); s.id = 'ink-js'; s.src = me.src.replace(/interactive\.js(\?.*)?$/, 'ink.js?v=20261104a'); document.body.appendChild(s);
    }
    // a button that saves a picture of the whole screen (snap.js, Can 04.11): every deck, teacher mode only
    const LOCALSNAP = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && /[?&]snaptest\b/.test(location.search);
    if (document.querySelector('.reveal') && (TEACHER || LOCALSNAP) && me && !document.getElementById('snap-js')) {
      const s = document.createElement('script'); s.id = 'snap-js'; s.src = me.src.replace(/interactive\.js(\?.*)?$/, 'snap.js?v=20261104a'); document.body.appendChild(s);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
