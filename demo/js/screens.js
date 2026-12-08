/* Meridian standalone demo — operational screens (mirrors the mission-operations DOM and class names). */
(function () {
  const D = window.MD_DATA, E = window.MD_ENGINE, Store = E.Store, X = window.MD_UI;
  const { esc, hm, dt, status, tone, card, meta, table, heading, tabs, req, visible, custName, stationName, trackerFor, phaseText } = X;
  const W = () => Store.state.world, ST = () => Store.state;
  const reached = (n) => ST().run[n] === 'done';
  const gateDone = (n) => ST().gate[n] === 'approved';
  const stDef = () => D.stages[ST().stage];
  const chip = (t, k) => '<span class="dm-tag ' + (k || '') + '">' + esc(t) + '</span>';
  const by = (a, n) => '<span class="dm-by">Prepared by ' + esc(D.agents[a].name) + '</span>';

  /* ---------- maps (offline: local equirectangular texture + SVG overlay) ---------- */
  function networkMap(active) {
    const px = (lon) => (lon + 180), py = (lat) => (90 - lat);
    const att = D.urgent.aoi, sv = D.stations[0];
    const marks = D.stations.map((s) => '<g><circle cx="' + px(s.lon) + '" cy="' + py(s.lat) + '" r="' + (s.hq ? 2 : 2.6) + '" class="' + (s.hq ? 'hq' : 'gs') + '"/><text x="' + (px(s.lon) + 4) + '" y="' + (py(s.lat) + 1.5) + '">' + esc(s.name.split(' (')[0]) + '</text></g>').join('');
    const link = active ? '<line x1="' + px(att.lon) + '" y1="' + py(att.lat) + '" x2="' + px(sv.lon) + '" y2="' + py(sv.lat) + '" class="link"/>' : '';
    return '<div class="dm-map"><svg viewBox="150 -10 130 80" preserveAspectRatio="xMidYMid slice"><image href="assets/earth-day.jpg" x="0" y="0" width="360" height="180"/>' + link + marks + '<circle cx="' + px(att.lon) + '" cy="' + py(att.lat) + '" r="2" class="aoi"/><text x="' + (px(att.lon) + 3) + '" y="' + (py(att.lat) - 2) + '">AOI-ATTICA-01</text></svg></div>';
  }
  function atticaMap(cloudPct, label) {
    const b = D.urgent.aoi.bbox, w = 420, h = 260, sx = (lon) => ((lon - b[0]) / (b[2] - b[0])) * w, sy = (lat) => h - ((lat - b[1]) / (b[3] - b[1])) * h;
    const poly = D.urgent.firePerimeter.map((p) => sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1)).join(' ');
    const blobs = [[60, 50, 70], [150, 90, 80], [260, 60, 75], [350, 110, 70], [90, 170, 80], [200, 190, 85], [310, 200, 70], [380, 40, 60], [40, 120, 60], [230, 130, 70], [140, 20, 55], [330, 160, 60]];
    const n = Math.round((cloudPct / 100) * blobs.length);
    const clouds = blobs.slice(0, n).map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] * 0.55 + '" class="cloud"/>').join('');
    return '<div class="dm-map"><svg viewBox="0 0 ' + w + ' ' + h + '"><rect width="' + w + '" height="' + h + '" class="land"/><path d="M0,200 C80,180 120,230 220,210 S380,230 420,200 L420,260 L0,260Z" class="sea"/><rect x="' + sx(23.65) + '" y="0" width="' + (sx(23.85) - sx(23.65)) + '" height="' + h + '" class="swath"/><polygon points="' + poly + '" class="fire"/><circle cx="' + sx(23.75) + '" cy="' + sy(38.08) + '" r="' + ((25 / 111) / (b[3] - b[1]) * h) + '" class="aoi-c"/>' + clouds + '<text x="10" y="18">' + esc(label || 'AOI-ATTICA-01 · bbox 23.55–23.95 E, 37.95–38.23 N') + '</text></svg></div>';
  }

  /* ---------- gantt ---------- */
  function gantt(rows, t0, t1) {
    const ms = (t) => typeof t === 'number' ? t : Date.parse(t);
    const a = ms(t0), b = ms(t1), now = ST().clock;
    const pos = (t) => Math.max(0, Math.min(100, ((ms(t) - a) / (b - a)) * 100));
    const ticks = []; for (let t = a; t <= b; t += 3600000) ticks.push('<i style="left:' + pos(t) + '%">' + hm(t) + '</i>');
    const body = rows.map((r) => '<div class="dm-row"><span>' + esc(r.label) + '</span><div class="dm-track">' + r.items.map((i) => '<b class="' + (i.cls || '') + ((pos(i.end) - pos(i.start)) < 9 ? (pos(i.start) > 80 ? ' outl' : ' out') : '') + '" title="' + esc(i.label) + '" style="left:' + pos(i.start) + '%;width:' + Math.max(0.7, pos(i.end) - pos(i.start)) + '%"><u>' + esc(i.label) + '</u></b>').join('') + (now >= a && now <= b ? '<s style="left:' + pos(now) + '%"></s>' : '') + '</div></div>').join('');
    return '<div class="dm-gantt"><div class="dm-axis"><span></span><div>' + ticks.join('') + '</div></div>' + body + '</div>';
  }

  /* ---------- generic ticket panel ---------- */
  function tracker(r) {
    const t = trackerFor(r);
    return '<ol class="stage-tracker">' + Object.keys(D.stageTitles).map((k) => '<li class="' + t[k].s + '"><span>' + esc(D.stageTitles[k]) + '</span><strong>' + esc(t[k].v) + '</strong></li>').join('') + '</ol>';
  }
  function nextAction(r) {
    if (r.id !== 'AR-1842') return phaseText(r) + ' — no action required from this operator.';
    const s = ST(), def = stDef(), g = def.gate, gs = s.gate[s.stage];
    if (r.hidden) return 'No action.';
    const rs = s.run[s.stage];
    if (s.stage <= 1) return 'Request received at 14:00 UTC — intake qualification started (customer, contract and SLA, authorised area, completeness, export screening).';
    if (def.agent && rs !== 'done' && gs !== 'approved') return rs === 'running' ? 'Agent investigation in progress…' : 'Run the agent assistance below to investigate this step, or proceed manually.';
    if (g && gs !== 'approved' && gs !== 'rejected') return 'Decision required: ' + D.gates[g].label + '.';
    if (gs === 'rejected') return 'Recommendation rejected — the request continues on the manual path.';
    return 'Step complete — continue with the next operational stage.';
  }
  function history(r) {
    const evs = W().events.filter((e) => e.ref === r.id).sort((a, b) => a.t.localeCompare(b.t));
    const items = evs.length ? evs.map((e) => '<li><time>' + dt(e.t, true) + ' · ' + esc(e.actor) + '</time><span>' + esc(e.text) + '</span></li>').join('') : '<li><time>—</time><span>No recorded events.</span></li>';
    const ass = r.id === 'AR-1842' ? '<li><time>Tasking</time><span>E. Rossi · Tasking Operator</span></li><li><time>Planning</time><span>M. Conti · L. Bianchi</span></li><li><time>Control</time><span>A. Greco</span></li><li><time>Delivery</time><span>T. Ferri · C. Romano</span></li>' : '<li><time>Assigned</time><span>Operations queue</span></li>';
    return '<div class="two-column">' + card('Workflow history', '', '<ul class="timeline">' + items + '</ul>') + card('Assignments', '', '<ul class="timeline">' + ass + '</ul>') + '</div>';
  }
  function ticket(r) {
    const a = r.acq ? hm(r.acq, true) + ' UTC' : '—';
    const m = meta([['Customer', custName(r)], ['Area of interest', r.area], ['Product', r.product || r.title], ['Priority', r.prio], ['Delivery deadline', dt(r.deadline) + ' UTC'], ['Satellite', r.sat || '—'], ['Acquisition window', a], ['Ground station', r.station ? stationName(r.station) : '—']]);
    return '<p><a href="#" data-act="back">← Back to backlog</a></p>' + card(esc(r.id) + ' · ' + esc(r.title), status(phaseText(r)), m + tracker(r) );
  }

  /* ---------- agent panel (embedded in the operational screens) ---------- */
  function trace(n, upTo) {
    return D.runs[n].steps.map((s, i) => {
      const k = i < upTo ? 'done' : i === upTo ? 'live' : 'wait';
      return '<li class="dm-step ' + k + '"><span class="dm-ic">' + (k === 'done' ? '✓' : k === 'live' ? '' : '·') + '</span><div><b>' + esc(s.tool) + '</b> <code>' + esc(s.call) + '</code>' + (k === 'done' ? '<small>' + esc(s.result) + '</small>' : '') + '</div></li>';
    }).join('');
  }
  function compare(c) {
    return '<div class="dm-compare"><h3>' + esc(c.title) + '</h3>' + table(['', 'Before', 'After recommendation'], c.rows.map((r) => '<tr><td>' + esc(r[0]) + '</td><td class="b">' + esc(r[1]) + '</td><td class="a">' + esc(r[2]) + '</td></tr>')) + '</div>';
  }
  function lifecycle(n) {
    const s = ST(), ex = s.executed[n], gs = s.gate[n], g = D.stages[n].gate ? D.gates[D.stages[n].gate] : null;
    const appr = s.audit.filter((a) => a.stage === n && a.kind === 'approval');
    const c1 = '<li class="done"><b>Recommended</b><small>' + (D.stages[n].agent ? D.agents[D.stages[n].agent].name : 'Operational validation') + '</small></li>';
    const c2 = gs === 'approved' ? '<li class="done"><b>Approved</b><small>' + appr.map((a) => esc(a.actor.split(' · ')[0])).join(' · ') + ' · ' + hm(ex.approvedAt, true) + '</small></li>' : gs === 'rejected' ? '<li class="bad"><b>Rejected</b><small>Operator decision</small></li>' : '<li><b>Approval</b><small>Awaiting ' + esc(g.who.map((k) => D.people[D.personKeys[k]].role).join(' + ')) + '</small></li>';
    const c3 = gs === 'approved' ? '<li class="done"><b>Executed</b><small>' + hm(ex.executedAt, true) + ' · ' + esc(g.exec) + '</small></li>' : '<li><b>Executed</b><small>After approval</small></li>';
    return '<ol class="dm-life">' + c1 + c2 + c3 + '</ol>';
  }
  function impactedIds() {
    const n = ST().stage, im = D.impact && D.impact[n], out = {};
    if (!im || ST().run[n] !== 'done') return out;
    im.rows.forEach((r) => { if (r.kind === 'none') return; (r.id.match(/AR-\d+/g) || []).forEach((id) => { if (id !== 'AR-1842') out[id] = r.kind === 'protected' ? 'ok' : 'warn'; }); });
    return out;
  }
  function plainWords(n) {
    const p = D.impact && D.impact[n] && D.impact[n].plain; if (!p) return '';
    return '<div class="dm-plain"><div><small>1 · The situation</small><p>' + esc(p.situation) + '</p></div><div><small>2 · What the agent did</small><p>' + esc(p.agent) + '</p></div><div><small>3 · What it means</small><p>' + esc(p.result) + '</p></div></div>';
  }
  function backlogImpact(n, gs) {
    const im = D.impact && D.impact[n]; if (!im) return '';
    const applied = gs === 'approved', rejected = gs === 'rejected';
    const tag = applied ? '<span class="dm-pill ok">Applied to the backlog</span>' : rejected ? '<span class="dm-pill bad">Rejected — backlog unchanged</span>' : '<span class="dm-pill warn">Proposed — applied only after approval</span>';
    const rows = im.rows.map((r) => '<tr class="dm-k-' + r.kind + '"><td><b>' + esc(r.id) + '</b><div class="cell-sub">' + esc(r.what) + '</div></td><td class="b">' + esc(r.before) + '</td><td class="a">' + esc(rejected ? 'No change' : r.after) + '</td></tr>').join('');
    return '<div class="dm-impact"><h3>Impact on the backlog and other requests ' + tag + '</h3>' + table(['Request', 'Before', rejected ? 'Result' : (applied ? 'Now' : 'If approved')], [rows]) + '</div>';
  }
  function agentPanel(n) {
    const s = D.stages[n], run = D.runs[n], st = ST(), rs = st.run[n], gs = st.gate[n], g = s.gate ? D.gates[s.gate] : null, ag = s.agent ? D.agents[s.agent] : null;
    const title = ag ? esc(ag.name) + ' · ' + ag.level : 'MissionControl · Human authorization';
    let aside, body = '';
    if (rs === 'idle') {
      aside = status('Ready', 'blue');
      body = '<div class="dm-teaser"><b>The situation:</b> ' + esc(((D.impact || {})[n] || { plain: { situation: '' } }).plain.situation) + '</div><p>' + esc(ag.role) + '</p><div class="dm-manual"><strong>Without agent assistance</strong><ul>' + run.manual.steps.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul><small>Typical manual effort ≈ ' + run.manual.minutes + ' min</small></div><div class="action-bar"><button class="btn primary" data-act="run">Run ' + esc(ag.name) + '</button></div>';
    } else if (rs === 'running') {
      const up = Math.min(U().anim, run.steps.length);
      aside = status('Investigating…', 'warn') + ' <span class="dm-elapsed">Agent activity 00:' + X.pad(Math.min(59, Math.round(U().anim * 2.2))) + '</span>';
      body = '<ul class="dm-steps">' + trace(n, up) + '</ul>';
    } else {
      aside = gs === 'approved' ? status('Approved', 'good') : gs === 'rejected' ? status('Rejected', 'bad') : status(g ? 'Decision required' : 'Ready', 'warn');
      body += plainWords(n);
      if (run.rec) body += '<div class="dm-rec"><h3>' + esc(run.rec.title) + '</h3><p>' + esc(run.rec.body) + '</p></div>';
      if (run.steps.length) body += '<details class="record-disclosure"><summary>Investigation · ' + run.steps.length + ' tool calls</summary><ul class="dm-steps">' + trace(n, 99) + '</ul></details>';
      body += '<div class="dm-cols"><div><h3>Constraints considered</h3><ul class="dm-list">' + run.constraints.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul></div>' + (run.manual ? '<div><h3>Operator effort</h3><p class="fine">Manual ≈ ' + run.manual.minutes + ' min · agent preparation in seconds</p></div>' : '') + '</div>';
      body += backlogImpact(n, gs);
      if (run.impact) body += compare(run.impact);
      if (gs === 'rejected') body += '<p class="warning-box">Recommendation rejected. Projected delivery now follows the manual path: ' + esc(W().eta.label) + '. ' + esc(W().eta.basis) + '</p>';
      body += '<p class="info-strip">' + esc(run.validation) + '</p>' + (g ? lifecycle(n) : '');
      if (g && gs === 'pending') body += '<div class="action-bar"><button class="btn primary" data-act="approve">Approve</button><button class="btn danger" data-act="reject">Reject</button></div>';
      if (gs === 'rejected') body += '<div class="action-bar"><button class="btn" data-act="reconsider">Reconsider</button></div>';
      if (gs === 'approved' && X.U) body += '<div class="action-bar"><button class="btn primary" data-act="next">Continue to next stage</button></div>';
    }
    return '<section class="card dm-agent" id="agent-panel"><header class="card-title"><h2>' + title + '</h2><aside>' + aside + '</aside></header><div class="padded">' + body + '</div></section>';
  }
  const U = () => X.U;
  function agentBanner(Uo) {
    const d = stDef(), st = ST(), n = d.id;
    if ((n === 1 || (n === 0 && st.introduced)) && Uo.app === 'tasking') return '<section class="dm-banner idle"><div class="dm-bot"><span></span></div><div class="dm-bt"><small>AI AGENT · L4</small><h2>Tasking Intake Agent</h2><p>AR-1842 received at 14:00 UTC — intake qualification started automatically.</p></div><div class="dm-bs"><em>Qualification started</em><button class="btn primary" data-act="next">Follow the qualification</button></div></section>';
    if (!d.agent || d.app !== Uo.app || (d.tab && Uo.tab && d.tab !== Uo.tab)) return '';
    const ag = D.agents[d.agent], run = D.runs[n], rs = st.run[n], gs = st.gate[n];
    let cls = 'idle', badge = 'Ready to assist', line = esc(ag.role), btn = '<button class="btn primary" data-act="run">Run ' + esc(ag.name) + '</button>';
    if (rs === 'running') {
      const i = Math.min(U().anim, run.steps.length - 1), cur = run.steps[i];
      cls = 'live'; badge = 'Working — step ' + (i + 1) + ' / ' + run.steps.length; line = '<b>' + esc(cur.tool) + '</b> <code>' + esc(cur.call) + '</code>';
      btn = '';
    } else if (rs === 'done') {
      cls = 'done'; btn = '';
      badge = gs === 'approved' ? 'Recommendation approved' : gs === 'rejected' ? 'Recommendation rejected' : 'Recommendation ready — your decision';
      line = run.rec ? esc(run.rec.title) : '';
    }
    return '<section class="dm-banner ' + cls + '"><div class="dm-bot"><span></span></div><div class="dm-bt"><small>AI AGENT · ' + esc(ag.level || '') + '</small><h2>' + esc(ag.name) + '</h2><p>' + line + '</p></div><div class="dm-bs"><em>' + badge + '</em>' + btn + '</div></section>';
  }
  const panelFor = (app, tab) => { const d = stDef(); const r = req('AR-1842'); if (r.hidden) return ''; return d.app === app && (!d.tab || d.tab === tab) && (d.agent || d.gate) && U().request === 'AR-1842' ? agentPanel(d.id) : ''; };

  /* ---------- surfaces ---------- */
  function checksTable(n) {
    const run = D.runs[n], done = reached(n), running = ST().run[n] === 'running';
    const upto = running ? Math.floor(Math.min(U().anim, run.steps.length) / run.steps.length * run.checks.length) : 0;
    return table(['Check', 'Result', 'Detail'], run.checks.map((c, i) => {
      if (done || n === 5) return '<tr><td>' + esc(c[0]) + '</td><td>' + status(n === 5 && gateDone(5) ? 'Pass' : c[1]) + '</td><td>' + esc(c[2]) + '</td></tr>';
      if (running) return '<tr><td>' + esc(c[0]) + '</td><td>' + (i < upto ? status('Checked', 'good') : status('Checking…', 'warn')) + '</td><td>' + (i < upto ? esc(c[2]) : '—') + '</td></tr>';
      return '<tr><td>' + esc(c[0]) + '</td><td>' + status('Not checked', 'blue') + '</td><td>—</td></tr>';
    }));
  }
  function taskingSurface(tab) {
    const r = req('AR-1842'), u = D.urgent;
    if (tab === 'priority') {
      const sched = W().requests.filter((x) => !x.hidden && x.phase === 'scheduled' && x.id !== 'AR-1842');
      const rows = sched.map((x) => '<tr><td><b>' + x.id + '</b><div class="cell-sub">' + esc(x.title) + '</div></td><td>' + esc(custName(x)) + '</td><td>' + esc(x.prio) + '</td><td>' + esc(x.sat) + ' · ' + hm(x.acq) + '</td><td>' + (x.protectedWork ? status('Protected', 'warn') : status('Flexible', 'blue')) + '</td></tr>').join('');
      let out = card('Committed work in the window', '', table(['Request', 'Customer', 'Priority', 'Satellite · acquisition', 'Commitment'], [rows]), '', true);
      if (reached(3)) out += card('Arbitration options', by('priority'), table(['Option', 'Description', 'Agent view'], D.runs[3].options.map((o) => '<tr><td><b>' + o[0] + '</b></td><td>' + esc(o[1]) + '</td><td>' + status(o[2], o[2] === 'Recommended' ? 'good' : o[2] === 'Discouraged' ? 'bad' : 'warn') + '</td></tr>')), '', true);
      return out;
    }
    const m = meta([['Customer', custName(r)], ['Contract', u.contract], ['SLA', u.sla + ' · 4 h'], ['Licence', u.licence], ['Area requested', u.aoi.id + ' · Attica, Greece'], ['Product', u.product], ['Requirements', u.resolution + ' · cloud ' + u.cloudMax + ' · coverage ' + u.coverageMin], ['Delivery deadline', '18:00 UTC · 14 Jul 2026']]);
    return card('Review the customer request', r.stages.intake.v === 'Approved' ? status('Accepted', 'good') : status(r.stages.intake.v), m + '<div class="source-strip"><span>CRM · customer, contract, entitlement &amp; SLA</span><span>SharePoint · internal procedures &amp; guidelines</span><small>tasking-intake-procedure-v1.docx</small></div>') +
      card('Qualification checks', reached(2) ? by('intake') : '', checksTable(2), '', true);
  }
  function plannerSurface() {
    const s = ST(), planV2 = gateDone(8), v2rec = reached(8);
    const verdict = (o) => {
      if (planV2) return o.id === 'OPP-7712' ? ['Used — failed QC', 'bad'] : o.id === 'OPP-7713' ? ['Selected', 'good'] : null;
      if (v2rec && o.id === 'OPP-7713') return ['Recommended', 'good'];
      if (reached(4)) { if (o.id === 'OPP-7712' && gateDone(4)) return ['Selected', 'good']; return null; }
      return ['Not screened', 'blue'];
    };
    const rows = D.opportunities.filter((o) => o.id !== 'OPP-7713' || reached(4) || s.stage >= 4).map((o) => {
      const v = verdict(o) || [o.verdict, tone(o.verdict)];
      const hid = !reached(4) && o.id === 'OPP-7713';
      return '<tr><td><b>' + o.id + '</b></td><td>' + o.sat + '</td><td>' + dt(o.time, true) + '</td><td>' + (hid ? '—' : o.cloud) + '</td><td>' + (hid ? '—' : status(v[0], v[1])) + '</td><td>' + (reached(4) ? esc(o.reason) : '—') + '</td></tr>';
    }).join('');
    const mis = W().missions.filter((m) => m.id === 'AR-1842');
    const plan = meta([['Mission plan', W().plan.id + ' · ' + W().plan.version], ['Primary acquisition', mis[0] ? mis[0].sat + ' · ' + hm(mis[0].start, true) + '–' + hm(mis[0].end, true) : 'Not planned'], ['Standby', gateDone(4) && !planV2 ? 'OPP-7713 · OPT-14 · 15:20:00' : planV2 ? 'Activated' : '—'], ['Command plan', gateDone(8) ? 'CP-20260714-022' : D.mission.commandPlan]]);
    const cloudPct = s.stage >= 8 ? 9 : 12;
    return '<div class="dm-grid2">' + card('Area of interest', status('AOI-ATTICA-01', 'blue'), atticaMap(cloudPct, 'Forecast cloud ' + cloudPct + ' % · fire perimeter and swath')) + card('Mission summary', '', plan) + '</div>' + card('Observation windows & acquisition plans', reached(4) ? by('planning') : '', table(['Opportunity', 'Satellite', 'Time UTC', 'Forecast cloud', 'Verdict', 'Reason'], [rows]), '', true);
  }
  function groundSurface() {
    const s = ST(), second = s.stage >= 9, id = second ? 'GP-99186' : 'GP-99182';
    const res = W().reservations.find((r) => r.id === id);
    const contact = res ? meta([['Satellite', res.sat], ['Station', stationName(res.station) + ' · ' + res.ant], ['Contact window', hm(res.start, true) + '–' + hm(res.end, true) + ' UTC'], ['Reception', status(res.state)], ['Data volume', '9 GB at ' + res.rate], ['Link margin', '0 %']].map((p, i) => i === 3 ? [p[0], p[1], true] : p)) : '<p class="empty">No contact planned.</p>';
    const resRows = W().reservations.filter((r) => r.station === 'gs-norway').sort((a, b) => a.start.localeCompare(b.start)).map((r) => '<tr class="' + (r.req === 'AR-1842' ? 'dm-hl' : '') + '"><td><b>' + r.id + '</b></td><td>' + r.ant + '</td><td>' + hm(r.start, true) + '–' + hm(r.end, true) + '</td><td>' + r.sat + '</td><td>' + r.req + '</td><td>' + status(r.state) + '</td></tr>').join('');
    const q = W().queue.slice().sort((a, b) => a.start.localeCompare(b.start)).map((x) => '<tr class="' + (x.id === 'AR-1842' ? 'dm-hl' : '') + '"><td><b>' + x.id + '</b></td><td>' + hm(x.start) + '–' + hm(x.end) + '</td><td>' + esc(x.note) + '</td></tr>').join('');
    return '<div class="dm-grid2">' + card('Partner-network contact', second ? 'Second attempt' : 'First attempt', contact) + card('Ground network', '', networkMap(true)) + '</div>' +
      card('Svalbard antenna reservations', reached(6) || reached(9) ? by('downlink') : '', table(['Reservation', 'Antenna', 'Window UTC', 'Satellite', 'Request', 'State'], [resRows]), '', true) +
      card('Processing queue · PDGS-OPT-01', '', table(['Request', 'Slot', 'Note'], [q]), '', true);
  }
  function metric(k, v, t) { return '<div class="dm-metric ' + (t || '') + '"><span>' + esc(k) + '</span><strong>' + esc(v) + '</strong></div>'; }
  function productionSurface() {
    const s = ST(), second = s.stage >= 9, n = second ? 10 : 7, qa = D.runs[n].qa, shown = reached(n);
    const prod = second ? 'EO-2026-88292' : 'EO-2026-88291';
    const steps = D.processing.steps.map((p) => '<li class="' + (s.stage >= (second ? 10 : 7) ? 'done' : '') + '"><span>' + esc(p[0]) + '</span><b>' + p[1] + ' min</b></li>').join('');
    const m = meta([['Product', prod], ['Processing job', second ? 'JOB-8822' : 'JOB-8821'], ['Raw dataset', second ? 'RAW-66292 · ACQ-66292' : 'RAW-66291 · ACQ-66291'], ['Pipeline', D.processing.pipeline]]);
    let q;
    if (shown) {
      const fail = qa.verdict === 'FAIL';
      q = '<div class="dm-qa"><div class="dm-metrics">' + metric('Measured cloud', qa.cloud, fail ? 'bad' : 'good') + metric('Forecast cloud', qa.forecast) + metric('Smoke', qa.smoke, fail ? 'bad' : 'good') + metric('Usable coverage', qa.coverage, fail ? 'bad' : 'good') + metric('Quality gate', qa.verdict, fail ? 'bad' : 'good') + '</div><div class="dm-img"><img src="assets/attica-optical-' + (fail ? 'clouded' : 'clear') + '.webp" alt="Attica optical scene"><small>' + prod + ' · ' + (fail ? 'withheld' : 'approved for delivery') + '</small></div></div>';
    } else q = '<p class="empty">Quality review in progress — measurements will appear once the review completes.</p>';
    let out = '<div class="dm-grid2">' + card('Raw datasets, processing & quality', '', m + '<ol class="pipeline">' + steps + '</ol>') + card('Quality assessment', shown ? by('delivery') : '', q) + '</div>';
    if (gateDone(10)) out += card('Publication & delivery', status('Delivered', 'good'), meta([['Delivery', 'DEL-44183'], ['Recipient', 'Greek Civil Protection'], ['Delivered', '15:52:00 UTC'], ['SLA', 'SLA-GR-EMERGENCY · met · 2 h 08 margin']]));
    return out;
  }
  function controlSurface() {
    const s = ST(), v2 = gateDone(8), acq = Date.parse(v2 ? D.T('15:20:00') : D.T('14:30:00'));
    const at = (o) => hm(acq + o * 1000, true);
    const seq = [['Payload preparation', at(-141)], ['Slew to target', at(-113)], ['Payload ready', at(-8)], ['Acquisition start', at(0)], ['Acquisition stop', at(38)], ['Return to nominal', at(59)]];
    const released = v2 || (gateDone(5) && !s.stage >= 8) || s.stage > 5;
    const steps = D.runs[5].checks.map((c, i) => { const done = i === 0 || s.stage > 5 || gateDone(5); return '<li class="' + (done ? 'done' : '') + '"><b>' + esc(c[0]) + '</b><span>' + status(done ? (i === 0 ? 'Pass' : 'Approved') : 'Pending') + '</span><small>' + esc(c[2]) + '</small></li>'; }).join('');
    const upload = v2 ? '15:17:00–15:17:30' : '14:25:00–14:25:30';
    return '<div class="dm-grid2">' + card('Human authorization', status(v2 ? 'CP-20260714-022' : 'CP-20260714-021', 'blue'), '<ol class="approval-steps dm-approval">' + steps + '</ol>') + card('Command plan', status(v2 || s.stage > 5 ? 'Released' : 'Awaiting release'), meta([['Plan version', v2 ? 'v2' : 'v1'], ['TT&C upload', upload + ' UTC'], ['Satellite', v2 ? 'OPT-14' : 'OPT-02']]) + table(['Command', 'Time UTC'], seq.map((x) => '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'))) + '</div>';
  }

  /* ---------- lists ---------- */
  const TABS = {
    tasking: [['intake', 'Awaiting validation', ['intake']], ['planning', 'Ready for planning', ['planning']], ['all', 'All requests', null]],
    planner: [['plan', 'To plan', ['planning']], ['sched', 'Scheduled', ['scheduled']], ['exc', 'Exceptions', ['hold']]],
    ground: [['sched', 'Scheduled', ['scheduled']], ['recv', 'Receiving & queued', ['queued', 'received']]],
    control: [['appr', 'Approval queue', ['planning', 'scheduled']], ['mon', 'Monitoring', ['queued', 'received']], ['done', 'Completed', ['delivered']]],
    production: [['in', 'Incoming data', ['received']], ['prog', 'In progress', ['queued', 'hold']], ['pub', 'Ready to publish', ['publish']], ['done', 'Completed', ['delivered']]]
  };
  const LIST = { tasking: ['TASKING DESK', 'Request backlog'], planner: ['ORBITPLANNER', 'Acquisition planning backlog'], ground: ['GROUNDLINK', 'Downlink planning backlog'], control: ['MISSIONCONTROL', 'Operational approval queue'], production: ['GEOFACTORY', 'Processing backlog'] };
  function list(Uo) {
    const cfg = TABS[Uo.app], all = visible();
    const urgent = req('AR-1842'); let active = Uo.listTab[Uo.app];
    if (!active) { const t = cfg.find((c) => c[2] && !urgent.hidden && c[2].includes(urgent.phase)); active = t ? t[0] : cfg[0][0]; }
    const def = cfg.find((c) => c[0] === active), rows = all.filter((r) => !def[2] || def[2].includes(r.phase)).sort((a, b) => (a.id === 'AR-1842' ? -1 : b.id === 'AR-1842' ? 1 : (a.rank || 99) - (b.rank || 99) || a.deadline.localeCompare(b.deadline)));
    const count = (c) => all.filter((r) => !c[2] || c[2].includes(r.phase)).length;
    const kpis = '<div class="kpi-row">' + cfg.map((c) => '<button class="kpi' + (c[0] === active ? ' selected' : '') + '" data-act="tab" data-scope="list" data-tab="' + c[0] + '"><span>' + esc(c[1]) + '</span><strong>' + count(c) + '</strong></button>').join('') + '<button class="kpi warn" data-act="tab" data-scope="list" data-tab="' + active + '"><span>High priority</span><strong>' + all.filter((r) => /High|Emergency/.test(r.prio)).length + '</strong></button></div>';
    const imp = impactedIds(); const trs = rows.map((r) => '<tr class="clickable-row' + (r.id === 'AR-1842' ? ' dm-hl' : '') + '" data-row data-act="open" data-app="' + Uo.app + '" data-req="' + r.id + '"><td><b>' + r.id + '</b>' + (r.id === 'AR-1842' && !(Uo.seen || {})['AR-1842'] ? ' <span class="dm-pill new">New</span>' : '') + (imp[r.id] ? ' <span class="dm-pill ' + imp[r.id] + '">' + (imp[r.id] === 'warn' ? 'Impacted' : 'Protected') + '</span>' : '') + '<div class="cell-sub">' + esc(r.title) + '</div></td><td>' + esc(custName(r)) + '<div class="cell-sub">' + esc(r.area) + '</div></td><td>' + status(r.prio, /Emergency/.test(r.prio) ? 'bad' : /High/.test(r.prio) ? 'warn' : 'blue') + '</td><td>' + (r.submitted ? hm(r.submitted) : '—') + '</td><td>' + dt(r.deadline) + '</td><td>' + status(phaseText(r)) + '</td><td>' + (r.sat ? r.sat + '<div class="cell-sub">' + hm(r.acq) + ' · ' + esc(stationName(r.station)) + '</div>' : '—') + '</td></tr>').join('');
    const actionable = rows.length;
    return '<section class="simple-operations">' + (Uo.app === 'tasking' && ST().introduced && stDef().id <= 1 ? agentBanner(Uo) : (stDef().id === 2 ? agentPanel(2) : '')) + decisionCard(Uo) + heading(LIST[Uo.app][0], LIST[Uo.app][1], status(actionable + ' actionable', 'blue')) + kpis + tabs('list', cfg.map((c) => [c[0], c[1], count(c)]), active) +
      card('Requests', '<input data-filter placeholder="Filter requests" class="dm-filter">', table(['Request', 'Customer / area', 'Priority', 'Received UTC', 'Deadline UTC', 'Stage', 'Acquisition'], [trs || '<tr><td colspan="7" class="empty">No requests in this view.</td></tr>']), '', true) + '</section>';
  }

  function decisionCard(Uo) {
    const d = stDef(), st = ST(), r = req('AR-1842'); if (r.hidden || !d.gate || d.app !== Uo.app || st.run[d.id] !== 'done') return '';
    const gs = st.gate[d.id], run = D.runs[d.id], rec = run.rec ? '<p><b>Agent recommendation:</b> ' + esc(run.rec.title) + '</p>' : '';
    let btns = '', badge;
    if (gs === 'pending') { badge = status('Decision required', 'warn'); btns = '<div class="action-bar"><button class="btn primary" data-act="approve">Approve</button><button class="btn danger" data-act="reject">Reject</button></div>'; }
    else if (gs === 'approved') { badge = status('Approved by the operator', 'good'); btns = '<div class="action-bar"><button class="btn primary" data-act="next">Continue to next stage</button></div>'; }
    else { badge = status('Rejected by the operator', 'bad'); btns = '<div class="action-bar"><button class="btn" data-act="reconsider">Reconsider</button></div>'; }
    return '<div class="dm-decision ' + gs + '">' + card('Operator decision', badge, rec + '<p>' + esc(run.validation) + '</p>' + btns) + '</div>';
  }

  /* ---------- detail ---------- */
  function detail(Uo) {
    const r = req(Uo.request); if (!r) return list(Uo);
    const live = r.id === 'AR-1842' && !r.hidden; let tab = Uo.tab, pnl = '';
    if (live && Uo.app === 'tasking') tab = Uo.tab || (stDef().app === 'tasking' && stDef().tab) || (ST().stage > 3 ? 'priority' : 'validation');
    if (live) pnl = panelFor(Uo.app, tab);
    let out = '<section class="simple-operations">' + (live ? agentBanner(Uo) : '') + pnl + ticket(r);
    out += (live ? decisionCard(Uo) : '') + card('Next action', '', '<p>' + esc(nextAction(r)) + '</p>');
    if (r.id === 'AR-1842' && !r.hidden) {
      if (Uo.app === 'tasking') { out += tabs('detail', [['validation', 'Validation'], ['priority', 'Priority & commitments']], tab) + taskingSurface(tab); }
      else if (Uo.app === 'planner') out += plannerSurface();
      else if (Uo.app === 'ground') out += groundSurface();
      else if (Uo.app === 'production') out += productionSurface();
      else if (Uo.app === 'control') out += controlSurface();
    } else if (Uo.app === 'tasking') {
      out += card('Customer request', status(phaseText(r)), meta([['Customer', custName(r)], ['Area', r.area], ['Sensor', r.sensor], ['Submitted', r.submitted ? dt(r.submitted) + ' UTC' : '—']]) + '<div class="source-strip"><span>CRM · customer, contract, entitlement &amp; SLA</span><span>SharePoint · internal procedures &amp; guidelines</span></div>');
    }
    return out + history(r) + '</section>';
  }

  /* ---------- operations overview ---------- */
  function occ() {
    const all = visible(), s = ST(), r = req('AR-1842');
    const cnt = (p) => all.filter((x) => x.phase === p).length;
    const kpi = (l, v, w) => '<div class="kpi' + (w ? ' warn' : '') + '"><span>' + l + '</span><strong>' + v + '</strong></div>';
    const kpis = '<div class="kpi-row">' + kpi('Awaiting intake', cnt('intake')) + kpi('Ready for planning', cnt('planning')) + kpi('Scheduled', cnt('scheduled')) + kpi('Processing queue', cnt('queued') + cnt('received')) + kpi('Quality hold', cnt('hold'), cnt('hold')) + kpi('Delivered', cnt('delivered')) + '</div>';
    const sats = {}; W().missions.forEach((m) => { (sats[m.sat] = sats[m.sat] || []).push({ start: m.start, end: m.end, label: m.id, cls: m.kind }); });
    const rows = Object.keys(sats).sort().map((k) => ({ label: k, items: sats[k] }));
    const gs = []; D.stations.filter((x) => !x.hq).forEach((x) => x.antennas.forEach((a) => gs.push({ label: x.name.split(' (')[0] + ' ' + a, items: W().reservations.filter((p) => p.station === x.id && p.ant === a).map((p) => ({ start: p.start, end: p.end, label: p.req + ' ' + p.id, cls: p.req === 'AR-1842' ? 'urgent' : '' })) })));
    const stationCards = D.stations.filter((x) => !x.hq).map((x) => '<div class="system-card"><b>' + esc(x.name) + '</b><span>' + x.antennas.length + ' antenna' + (x.antennas.length > 1 ? 's' : '') + ' · elevation mask ' + x.elevMask + '°</span>' + status('Available', 'good') + '</div>').join('');
    const commit = all.filter((x) => x.protectedWork || x.phase === 'scheduled').map((x) => '<tr><td><b>' + x.id + '</b></td><td>' + esc(custName(x)) + '</td><td>' + esc(x.title) + '</td><td>' + (x.sat || '—') + ' · ' + hm(x.acq) + '</td><td>' + dt(x.deadline) + '</td><td>' + (x.protectedWork ? status('Protected', 'warn') : status('Standard', 'blue')) + '</td></tr>').join('');
    const evs = W().events.slice().sort((a, b) => b.t.localeCompare(a.t)).slice(0, 8).map((e) => '<li><time>' + dt(e.t, true) + ' · ' + esc(e.actor) + '</time><span>' + esc(e.text) + '</span></li>').join('');
    const fl = D.meta.fleet;
    const fleet = '<p class="fine">' + fl.satellites + ' satellites (' + fl.sar + ' SAR + ' + fl.optical + ' optical) · ' + fl.planes + ' planes of ' + fl.perPlane + ' · ' + fl.nominal + ' nominal, ' + fl.degraded + ' degraded, ' + fl.maintenance + ' in maintenance</p>' + table(['Satellite', 'Status', 'Allocation'], D.fleet.map((f) => '<tr><td><b>' + f.id + '</b></td><td>' + status(f.status) + '</td><td>' + esc(f.note) + '</td></tr>'));
    const cmp = !r.hidden ? card('AR-1842 · delivery projection', status(W().eta.label, W().eta.tone === 'bad' ? 'bad' : W().eta.tone === 'warn' ? 'warn' : 'good'), meta([['Target', '18:00 UTC · 14 Jul 2026'], ['Projected delivery', W().eta.label + (W().eta.margin ? ' · ' + W().eta.margin : '')], ['Basis', W().eta.basis], ['Manual baseline', D.manualEtaAll.label + ' · ' + D.manualEtaAll.margin]])) : '';
    return '<section class="simple-operations">' + heading('OPERATIONS OVERVIEW', 'Operations overview', status(s.stage === 0 ? 'Normal operations' : 'Urgent request active', s.stage === 0 ? 'good' : 'warn')) + kpis + cmp +
      card('Mission schedule · 14:00–18:00 UTC', '', gantt(rows, D.T('14:00'), D.T('18:00')), '', false) +
      card('Ground station schedule', '', gantt(gs, D.T('14:00'), D.T('18:00'))) +
      '<div class="dm-grid2">' + card('Ground network', '', '<div class="cross-system-grid">' + stationCards + '</div>' + networkMap(false)) + card('Constellation availability', '', fleet) + '</div>' +
      card('Scheduled missions & commitments', '', table(['Request', 'Customer', 'Mission', 'Satellite · acquisition', 'Deadline UTC', 'Commitment'], [commit]), '', true) +
      '<div class="dm-grid2">' + card('Operational constraints', '', '<ul class="dm-list">' + D.constraints.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>') + card('Operations journal', '', '<ul class="timeline">' + evs + '</ul>') + '</div></section>';
  }

  /* ---------- customer portal ---------- */
  function portal() {
    const s = ST(), r = req('AR-1842'), mine = W().requests.filter((x) => x.cust === 'CUST-GR-CIVPROT' && !x.hidden);
    let form = '';
    if (r.hidden && s.stage <= 1) {
      form = card('New observation request', '', meta([['Product', 'Optical fire-impact map'], ['Area of interest', 'AOI-ATTICA-01 · Attica, Greece'], ['Requirements', '≤ 0.5 m · cloud ≤ 20 % · coverage ≥ 95 %'], ['Delivery deadline', '18:00 UTC · 14 Jul 2026'], ['Priority', 'Emergency']]) + '<div class="action-bar"><button class="btn primary" data-act="introduce">Submit request</button></div>');
    }
    if (!r.hidden && s.stage <= 1) form = '<p class="info-strip">Request AR-1842 submitted at 14:00 UTC and received by Meridian. Intake qualification starts automatically in the Tasking Desk.</p>';
    const trs = mine.map((x) => '<tr><td><b>' + x.id + '</b></td><td>' + esc(x.title) + '</td><td>' + esc(x.area) + '</td><td>' + status(phaseText(x)) + '</td><td>' + (x.id === 'AR-1842' ? esc(W().eta.label) : dt(x.deadline)) + '</td></tr>').join('');
    let prod = '';
    if (r.phase === 'delivered') prod = card('Delivered product · EO-2026-88292', status('Delivered', 'good'), '<div class="dm-qa"><div class="dm-img"><img src="assets/attica-optical-clear.webp" alt="Attica fire-impact map"></div>' + meta([['Product', 'Optical fire-impact map'], ['Delivered', '15:52 UTC · 14 Jul 2026'], ['Usable coverage', '97 %'], ['Licence', 'LIC-GR-CIVPROT']]) + '</div>');
    return '<section class="simple-operations">' + heading('CUSTOMER TASKING PORTAL', 'My observation requests', status('Greek Civil Protection', 'blue')) + form + card('Requests', '', table(['Request', 'Title', 'Area', 'Status', 'Delivery'], [trs]), '', true) + prod + '</section>';
  }

  function screen(Uo) {
    if (Uo.app === 'occ') return occ();
    if (Uo.app === 'portal') return portal();
    if (Uo.view === 'detail' && Uo.request) return detail(Uo);
    return list(Uo);
  }
  window.MD_SCREENS = { screen, agentPanel };
})();
