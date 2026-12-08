/* Presenter panel — hidden by default (F2 / Ctrl+Shift+P). */
(function () {
  const D = window.MD_DATA, E = window.MD_ENGINE, Store = E.Store, X = window.MD_UI;
  let open = false, timer = null, speed = 0, root;
  const $ = (s) => root.querySelector(s);
  const st = () => Store.state;
  function dispatch(a) { Store.dispatch(a); if (['next', 'goto'].includes(a.a)) X.followStage(); }
  const stage = () => D.stages[st().stage];

  function intro() { if (st().stage === 0) { dispatch({ a: 'next' }); } if (!st().introduced) dispatch({ a: 'introduce' }); X.followStage(); X.U.app = 'portal'; X.U.view = 'list'; X.U.request = null; X.render(); }
  function runAgent() { const n = st().stage; if (D.runs[n] && st().run[n] === 'idle') { X.U.timer && 0; dispatch({ a: 'run' }); } }
  function skip() { dispatch({ a: 'reveal' }); }
  function approve() { const n = st().stage; if (st().gate[n] === 'pending') { if (D.runs[n] && st().run[n] !== 'done') dispatch({ a: 'reveal' }); dispatch({ a: 'approve' }); } }
  function beat() {
    const s = st(), n = s.stage, g = D.stages[n].gate;
    if (n === 0) return intro();
    if (D.runs[n] && s.run[n] === 'idle' && D.stages[n].agent) return dispatch({ a: 'run' });
    if (s.run[n] === 'running') return skip();
    if (g && s.gate[g ? n : n] === 'pending') return approve();
    if (E.canNext(s)) return dispatch({ a: 'next' });
  }
  function back() { const s = st(); dispatch({ a: 'goto', n: Math.max(0, s.stage - 1) }); }
  function setPlay(x) {
    speed = x; clearInterval(timer); timer = null;
    if (x) timer = setInterval(() => { dispatch({ a: 'clock', adv: 10000 * x }); }, 250);
    refresh();
  }
  function reset() { setPlay(0); Store.reset(); X.U.app = 'occ'; X.U.view = 'list'; X.U.request = null; X.followStage(); X.render(); }

  function refresh() {
    if (!root) return;
    root.classList.toggle('open', open);
    if (!open) return;
    const s = st(), n = s.stage, d = D.stages[n], t = d.talk || {};
    const list = D.stages.map((x, i) => '<li class="' + (i === n ? 'cur' : i < n ? 'done' : '') + '" data-pg="' + i + '"><b>' + i + '</b> ' + X.esc(x.title) + '</li>').join('');
    const aud = s.audit.slice(-6).map((a) => '<li>' + X.hm(a.t, true) + ' · ' + X.esc(a.actor) + ' · ' + X.esc(a.text || a.kind) + '</li>').join('') || '<li>No decision recorded.</li>';
    const row = (l, v) => v ? '<dt>' + l + '</dt><dd>' + X.esc(v) + '</dd>' : '';
    root.innerHTML = '<header><b>Presenter</b><span>Stage ' + n + ' / ' + (D.stages.length - 1) + '</span><button data-p="hide" title="Hide (F2)">×</button></header>' +
      '<div class="pp-body"><h4>' + X.esc(d.title) + '</h4><dl>' + row('What', t.what) + row('Agent', t.agent) + row('Contribution', t.contribution) + row('Decision', t.decision) + row('Downstream', t.downstream) + '</dl>' +
      '<div class="pp-row"><button data-p="back">◀ Back</button><button class="p" data-p="beat">Next beat ▶</button><button data-p="next">Next stage</button></div>' +
      '<div class="pp-row"><button data-p="intro">Introduce AR-1842</button><button data-p="run">Run agent</button><button data-p="skip">Skip / reveal</button></div>' +
      '<div class="pp-row"><button data-p="approve">Approve</button><button data-p="reject">Reject</button><button data-p="reconsider">Reconsider</button></div>' +
      '<h5>Simulated mission time · ' + X.hm(s.clock, true) + ' UTC</h5><div class="pp-row"><button data-p="c60">+1 min</button><button data-p="c300">+5 min</button><button data-p="c1800">+30 min</button>' +
      '<button class="' + (speed === 1 ? 'p' : '') + '" data-p="play1">Play ×1</button><button class="' + (speed === 6 ? 'p' : '') + '" data-p="play6">×6</button><button data-p="pause">Pause</button></div>' +
      '<h5>Jump to stage</h5><ol class="pp-stages">' + list + '</ol><h5>Decision log</h5><ul class="pp-log">' + aud + '</ul>' +
      '<div class="pp-row"><button data-p="inspect">Inspect state</button><button class="d" data-p="reset">Reset</button></div>' +
      '<small>F2 panel · Space beat · ←/→ stage · Enter approve · Esc skip · F fullscreen · Shift+R reset</small>' +
      (X.U.inspect ? '<pre>' + X.esc(JSON.stringify({ stage: s.stage, gate: s.gate, run: s.run, eta: s.eta, clock: X.iso ? X.iso(s.clock) : s.clock }, null, 1)) + '</pre>' : '') + '</div>';
  }
  const actions = { hide() { open = false; refresh(); }, back, beat, next() { dispatch({ a: 'next' }); }, intro, run: runAgent, skip, approve, reject() { dispatch({ a: 'reject' }); }, reconsider() { dispatch({ a: 'reconsider' }); },
    c60() { dispatch({ a: 'clock', adv: 60000 }); }, c300() { dispatch({ a: 'clock', adv: 300000 }); }, c1800() { dispatch({ a: 'clock', adv: 1800000 }); },
    play1() { setPlay(1); }, play6() { setPlay(6); }, pause() { setPlay(0); }, inspect() { X.U.inspect = !X.U.inspect; refresh(); },
    reset() { if (confirm('Reset the whole scenario?')) reset(); } };

  function init() {
    root = document.getElementById('presenter');
    root.addEventListener('click', (e) => {
      const li = e.target.closest('[data-pg]'); if (li) return dispatch({ a: 'goto', n: +li.dataset.pg });
      const b = e.target.closest('[data-p]'); if (b && actions[b.dataset.p]) actions[b.dataset.p]();
    });
    const hot = document.getElementById('p-hot'); if (hot) hot.addEventListener('click', () => { open = !open; refresh(); });
    document.addEventListener('keydown', (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key;
      if (k === 'F2' || (e.ctrlKey && e.shiftKey && k.toLowerCase() === 'p')) { e.preventDefault(); open = !open; return refresh(); }
      if (k === ' ' || k === 'ArrowRight' && !open) { e.preventDefault(); return beat(); }
      if (k === 'ArrowRight') return actions.next();
      if (k === 'ArrowLeft') return back();
      if (k === 'Enter') return approve();
      if (k === 'Escape' || k === 's') return skip();
      if (k === 'f' || k === 'F') return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      if (k === 'h' || k === 'H') { open = false; return refresh(); }
      if (k === 'R') return actions.reset();
    });
  }
  window.MD_PRESENTER = { refresh, init };
})();
