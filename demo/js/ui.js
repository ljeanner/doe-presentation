/* Meridian standalone demo — UI helpers, shell and navigation. Vanilla JS, no framework, no network. */
(function () {
  const D = window.MD_DATA, E = window.MD_ENGINE, Store = E.Store;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hm = (v, sec) => { if (!v) return '—'; const d = new Date(typeof v === 'number' ? v : Date.parse(v)); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + (sec ? ':' + pad(d.getUTCSeconds()) : ''); };
  const dayOf = (v) => { const d = new Date(typeof v === 'number' ? v : Date.parse(v)); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const dt = (v, sec) => (!v ? '—' : (dayOf(v) === '14 Jul 2026' ? hm(v, sec) : dayOf(v).slice(0, 6) + ' ' + hm(v, sec)));
  const tone = (t) => {
    t = String(t);
    if (/fail|reject|hold|withheld|late|breach|discourag|decline/i.test(t) && !/hold\)|Held \(standby/i.test(t)) return 'bad';
    if (/review|pending|standby|escalat|degrad|maint|conflict|awaiting|recovery|expected|checks|risk|fallback|held|queued|information/i.test(t)) return 'warn';
    if (/pass|approv|confirm|released|deliver|eligible|reserved|recommend|ready|scheduled|complet|received|nominal|met|done|accepted|moved|published|available/i.test(t)) return 'good';
    return 'blue';
  };
  const status = (t, k) => '<span class="status ' + (k || tone(t)) + '">' + esc(t) + '</span>';
  const card = (title, aside, body, cls, raw) => '<section class="card ' + (cls || '') + '"><header class="card-title"><h2>' + title + '</h2>' + (aside ? '<aside>' + aside + '</aside>' : '') + '</header>' + (raw ? body : '<div class="padded">' + body + '</div>') + '</section>';
  const meta = (pairs) => '<dl class="metadata">' + pairs.map((p) => '<div><dt>' + esc(p[0]) + '</dt><dd>' + (p[2] ? p[1] : esc(p[1])) + '</dd></div>').join('') + '</dl>';
  const table = (cols, rows, cls) => '<div class="table-scroll"><table class="' + (cls || '') + '"><thead><tr>' + cols.map((c) => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  const heading = (over, title, aside) => '<div class="page-title"><div><div class="overline">' + esc(over) + '</div><h1>' + esc(title) + '</h1></div>' + (aside ? '<div class="title-meta">' + aside + '</div>' : '') + '</div>';
  const tabs = (scope, items, active) => '<div class="tabs" role="tablist">' + items.map((t) => '<button role="tab" aria-selected="' + (t[0] === active) + '" data-act="tab" data-scope="' + scope + '" data-tab="' + esc(t[0]) + '">' + esc(t[1]) + (t[2] != null ? ' <span class="count">' + t[2] + '</span>' : '') + '</button>').join('') + '</div>';

  const W = () => Store.state.world;
  const req = (id) => W().requests.find((r) => r.id === id);
  const visible = () => W().requests.filter((r) => !r.hidden);
  const custName = (r) => (D.customers[r.cust] || {}).name || r.cust;
  const stationName = (id) => { const s = D.stations.find((x) => x.id === id); return s ? s.name : '—'; };
  const app = (id) => D.apps.find((a) => a.id === id);
  const U = { app: 'occ', view: 'list', request: null, tab: null, listTab: {}, presenter: false, anim: 0, timer: null, inspect: null, hideChrome: false };

  const PHASE_TEXT = { intake: 'Pending validation', planning: 'Ready for planning', scheduled: 'Scheduled', queued: 'Queued for processing', received: 'Data received', hold: 'Quality hold', publish: 'Ready to publish', delivered: 'Delivered' };
  const phaseText = (r) => {
    if (r.stages) { const cur = ['intake', 'acquisitionPlanning', 'downlinkPlanning', 'operationalApproval', 'acquisitionExecution', 'dataReception', 'processingQc', 'delivery'].map((k) => r.stages[k]).filter((x) => x.s === 'current')[0]; if (r.phase === 'hold') return 'Quality hold'; if (cur) return cur.v; }
    return PHASE_TEXT[r.phase];
  };
  function trackerFor(r) {
    if (r.stages) return r.stages;
    const order = { intake: 0, planning: 1, scheduled: 3, queued: 5, received: 5, hold: 6, publish: 7, delivered: 8 }[r.phase];
    const keys = Object.keys(D.stageTitles), out = {};
    const vals = { intake: ['Pending validation', 'Approved'], acquisitionPlanning: ['To plan', 'Scheduled'], downlinkPlanning: ['To schedule', 'Scheduled'], operationalApproval: ['Checks pending', 'Released'], acquisitionExecution: ['Awaiting command upload', 'Completed'], dataReception: ['Expected', 'Received'], processingQc: ['Queued', 'Approved'], delivery: ['Ready to publish', 'Delivered'] };
    keys.forEach((k, i) => { out[k] = i < order ? { v: vals[k][1], s: 'done' } : i === order ? { v: r.phase === 'hold' ? 'Quality hold' : vals[k][0], s: 'current' } : { v: D.stageLabels[k][0], s: 'idle' }; });
    if (r.phase === 'delivered') keys.forEach((k) => { out[k] = { v: vals[k][1], s: 'done' }; });
    return out;
  }

  const NAV = ['portal', 'tasking', 'planner', 'ground', 'production', 'control'];
  const NAVCAP = { portal: 'CUSTOMER & INTAKE', planner: 'PLANNING & OPERATIONS', production: 'DELIVERY' };

  function sidebar() {
    const items = NAV.map((id) => { const a = app(id); return '<a href="#" data-act="nav" data-app="' + id + '" class="' + (U.app === id ? 'active' : '') + '"><span class="nav-code">' + a.code + '</span><span>' + esc(a.app) + '<small>' + esc(a.name) + '</small></span></a>'; });
    return '<aside class="si-sidebar"><a class="si-brand" href="#" data-act="nav" data-app="occ"><span>EO</span><div>MISSION SERVICES<small>OPERATIONS APPLICATIONS</small></div></a><p class="nav-caption">CUSTOMER &amp; INTAKE / CORE APPS</p><nav>' + items.join('') + '</nav><div class="sidebar-bottom"><a href="#" data-act="nav" data-app="occ">Operations overview</a></div></aside>';
  }
  function clockParts() { const c = Store.state.clock; return [hm(c, true), dayOf(c)]; }
  function etaChip() {
    const e = W().eta; if (!e || e.tone === 'idle') return '';
    return '<span class="dm-eta ' + e.tone + '" title="' + esc(e.basis) + '"><em>Projected delivery</em><b>' + esc(e.label) + '</b>' + (e.margin ? '<i>' + esc(e.margin) + '</i>' : '') + '</span>';
  }
  function header() {
    const a = app(U.app), [t, d] = clockParts();
    return '<header class="app-header"><div class="app-identity"><span class="app-monogram">' + a.code + '</span><div><strong>' + esc(a.app) + '</strong><small>' + esc(a.name) + '</small></div></div><div class="header-account"><span>' + esc(a.role) + '</span></div><div class="header-account"><b class="dm-clock">' + t + '</b><small>' + d + ' · UTC</small></div></header>';
  }
  function contextBar() {
    const r = req(U.request) || req('AR-1842');
    const opts = visible().map((x) => '<option value="' + x.id + '"' + (x.id === (U.request || '') ? ' selected' : '') + '>' + x.id + ' · ' + esc(x.title) + '</option>').join('');
    const r1 = req('AR-1842');
    return '<div class="context-bar"><span>Selected customer request</span><select data-act="select-req">' + '<option value="">All requests</option>' + opts + '</select>' + (U.request ? status(phaseText(req(U.request))) : '') + etaChip() + '<small>' + (r1.hidden ? '' : 'AR-1842 · revision ' + (1 + Store.state.audit.filter((x) => x.kind === 'approval').length) + ' · plan ' + (r1.planVersion || 'v0')) + '</small></div>';
  }
  function footer() { const [, d] = clockParts(); return '<footer class="app-footer"><span>' + esc(app(U.app).app) + '</span><span>' + d + ' · All times UTC</span></footer>'; }

  /* keep the agent banner outside the scrolling area so it is always visible */
  function hoistBanner() {
    const shell = document.querySelector('#stage .si-shell'), sm = shell && shell.querySelector('.si-main'), m = sm && sm.querySelector('main'); if (!m) return;
    const old = shell.querySelector(':scope > .dm-dock'); const keep = old ? old.scrollTop : 0; if (old) old.remove();
    const b = m.querySelector('.dm-banner'), p = m.querySelector('.dm-agent');
    if (!b && !p) { shell.classList.remove('has-dock'); return; }
    if (U.dockClosed) { if (b) b.remove(); if (p) p.remove(); shell.classList.remove('has-dock'); const o = document.createElement('button'); o.className = 'dm-dock-open'; o.dataset.act = 'dock'; o.textContent = '◀ AI agent'; shell.appendChild(o); return; }
    shell.classList.add('has-dock');
    const dock = document.createElement('aside'); dock.className = 'dm-dock';
    const x = document.createElement('button'); x.className = 'dm-dock-close'; x.dataset.act = 'dock'; x.title = 'Hide the agent panel'; x.textContent = 'Hide ▶'; dock.appendChild(x);
    if (b) dock.appendChild(b); if (p) dock.appendChild(p);
    shell.appendChild(dock); dock.scrollTop = keep;
  }
  function render() {
    const st = Store.state; const stageEl = document.getElementById('stage');
    const prev = stageEl.querySelector('main'); const top = prev ? prev.scrollTop : 0;
    const S = window.MD_SCREENS;
    const light = U.app === 'portal' ? ' customer-theme' : '';
    stageEl.innerHTML = '<div class="si-shell workspace-' + U.app + ' operator-theme' + light + '" data-workspace="' + U.app + '">' + sidebar() + '<div class="si-main">' + header() + contextBar() + '<main>' + S.screen(U) + '</main>' + footer() + '</div></div>';
    hoistBanner();
    const m = stageEl.querySelector('main'); if (m) m.scrollTop = top;
    document.title = app(U.app).app + ' · ' + app(U.app).name;
    if (window.MD_PRESENTER) window.MD_PRESENTER.refresh();
    if (st.run[st.stage] === 'running' && stageEl.querySelector('#agent-panel')) { startAnim(); const mm = stageEl.querySelector('main'); if (mm && !U.timer0) { U.timer0 = 1; mm.scrollTop = 0; } } else { stopAnim(); U.timer0 = 0; }
  }

  function followStage() {
    const s = Store.state, def = E.stageDef(s.stage);
    U.app = def.app; U.view = def.view; U.request = def.view === 'detail' ? 'AR-1842' : (def.id === 1 ? 'AR-1842' : null); U.tab = def.tab || null; U.listTab = {};
    if (s.stage === 0) U.request = null;
  }

  /* skippable agent animation: only touches its own container, never blocks the presenter */
  function stopAnim() { if (U.timer) { clearInterval(U.timer); U.timer = null; } }
  function startAnim() {
    if (U.timer) return; U.anim = 0; const n = Store.state.stage, total = D.runs[n].steps.length;
    U.timer = setInterval(() => {
      U.anim++; const el = document.getElementById('agent-panel');
      if (U.anim > total + 1) { stopAnim(); Store.dispatch({ a: 'reveal' }); return; }
      const m = document.querySelector('#stage main');
      if (m && window.MD_SCREENS) { const top = m.scrollTop; m.innerHTML = window.MD_SCREENS.screen(U); hoistBanner(); m.scrollTop = top; }
    }, 2200);
  }

  function act(el, ev) {
    const a = el.dataset.act;
    switch (a) {
      case 'nav': ev.preventDefault(); U.app = el.dataset.app; U.view = 'list'; U.request = null; U.tab = null; render(); break;
      case 'open': if (el.dataset.req) { U.seen = U.seen || {}; U.seen[el.dataset.req] = 1; } U.app = el.dataset.app || U.app; U.view = 'detail'; U.request = el.dataset.req; U.tab = null; render(); break;
      case 'back': ev.preventDefault(); U.view = 'list'; U.request = null; render(); break;
      case 'tab': if (el.dataset.scope === 'list') U.listTab[U.app] = el.dataset.tab; else U.tab = el.dataset.tab; render(); break;
      case 'select-req': break;
      case 'run': Store.dispatch({ a: 'run' }); break;
      case 'dock': U.dockClosed = !U.dockClosed; render(); break;
      case 'skip': stopAnim(); Store.dispatch({ a: 'reveal' }); break;
      case 'approve': Store.dispatch({ a: 'approve' }); break;
      case 'reject': Store.dispatch({ a: 'reject' }); break;
      case 'reconsider': Store.dispatch({ a: 'reconsider' }); break;
      case 'next': Store.dispatch({ a: 'next' }); break;
      case 'introduce': Store.dispatch({ a: 'introduce' }); break;
    }
  }
  function bind() {
    const root = document.getElementById('stage');
    root.addEventListener('click', (ev) => { const el = ev.target.closest('[data-act]'); if (el) act(el, ev); });
    root.addEventListener('change', (ev) => { const el = ev.target.closest('select[data-act=select-req]'); if (el) { if (el.value) { U.view = 'detail'; U.request = el.value; U.app = U.app === 'occ' || U.app === 'portal' ? 'tasking' : U.app; } else { U.view = 'list'; U.request = null; } render(); } });
    root.addEventListener('input', (ev) => { const el = ev.target.closest('input[data-filter]'); if (!el) return; const q = el.value.toLowerCase(); root.querySelectorAll('tbody tr[data-row]').forEach((tr) => { tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none'; }); });
    Store.on((st, a) => {
      if (a.live) { const c = document.querySelector('#stage .dm-clock'); if (c) c.textContent = clockParts()[0]; return; }
      const stageChanged = a.a === 'next' || a.a === 'goto' || a.a === 'reset' || a.a === 'introduce' && false;
      if (stageChanged) { followStage(); U.dockClosed = false; }
      if (a.a === 'introduce' && st.stage <= 1) { U.app = 'portal'; U.view = 'list'; U.request = null; }
      render();
    });
  }

  /* ambient simulated time: 1 s of presentation = 30 s of mission time, so the audience sees hours pass, not minutes */
  setInterval(() => { if (!document.hidden && Store.state) Store.dispatch({ a: 'clock', adv: 30, live: true }); }, 1000);
  window.MD_UI = { esc, hm, dt, dayOf, status, tone, card, meta, table, heading, tabs, W, req, visible, custName, stationName, app, U, phaseText, trackerFor, render, followStage, bind, stopAnim, pad };
})();
