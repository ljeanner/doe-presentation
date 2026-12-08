/* Deterministic scenario engine: state = replay(dataset, actionLog). No randomness, no network. */
(function () {
  const D = window.MD_DATA;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const ms = (iso) => Date.parse(iso);
  const iso = (m) => new Date(m).toISOString().replace('.000Z', 'Z');

  function find(arr, id) { return arr.find((x) => x.id === id); }
  function setPath(obj, path, val) {
    const segs = path.split('.');
    let cur = obj;
    segs.forEach((seg, i) => {
      const m = /^(\w+)\[([^\]]+)\]$/.exec(seg);
      const last = i === segs.length - 1;
      if (m) { cur = find(cur[m[1]], m[2]); if (!cur) throw new Error('Unknown selector ' + seg + ' in ' + path); }
      else if (last) cur[seg] = val;
      else cur = cur[seg];
    });
  }
  function apply(world, ops) {
    (ops || []).forEach((o) => {
      if (o.op === 'set') setPath(world, o.path, clone(o.value));
      else if (o.op === 'push') world[o.path].push(clone(o.value));
      else throw new Error('Unknown op ' + o.op);
    });
  }

  function initialWorld() {
    const urgent = clone(D.urgent);
    urgent.hidden = true; urgent.stages = clone(D.initialStages); urgent.rank = null; urgent.planVersion = null;
    const requests = clone(D.requests).concat([urgent]);
    const missions = D.requests.filter((r) => r.phase === 'scheduled' || r.phase === 'queued').map((r) => ({ id: r.id, sat: r.sat, start: r.acq, end: iso(ms(r.acq) + 38000), kind: r.protectedWork ? 'protected' : 'scheduled' }));
    return { requests, missions, reservations: clone(D.reservations), queue: clone(D.queue), plan: { id: D.mission.plan, version: 'v0' }, eta: clone(D.initialEta), events: [
      { t: D.T('13:52'), actor: 'GeoFactory', text: 'AR-1801 processing started', ref: 'AR-1801' },
      { t: D.T('13:56'), actor: 'Tasking Desk', text: 'AR-1843 submitted — awaiting validation', ref: 'AR-1843' }] };
  }
  function blank() {
    const t0 = ms(D.stages[0].t0);
    return { stage: 0, introduced: false, run: {}, gate: {}, clock: t0, world: initialWorld(), audit: [], etaBefore: null, executed: {} };
  }
  const stageDef = (n) => D.stages[n];
  const gateOf = (st, n) => (stageDef(n).gate ? D.gates[stageDef(n).gate] : null);
  const clampClock = (st) => { const s = stageDef(st.stage), nx = D.stages[st.stage + 1], hi = nx ? Math.max(ms(s.t1), ms(nx.t0) - 5000) : ms(s.t1); st.clock = Math.min(Math.max(st.clock, ms(s.t0)), hi); };
  const log = (st, kind, actor, text) => st.audit.push({ t: iso(st.clock), kind, actor, text, stage: st.stage });

  function enter(st, n) {
    st.stage = n; st.clock = ms(stageDef(n).t0); apply(st.world, (D.onEnter && D.onEnter[n]) || []);
    const s = stageDef(n); st.run[n] = st.run[n] || (s.agent || !s.gate ? 'idle' : 'done'); st.gate[n] = st.gate[n] || 'pending';
    log(st, 'system', 'Scenario clock', 'Stage ' + n + ' — ' + s.title);
  }
  function introduce(st) { if (st.introduced) return; st.introduced = true; apply(st.world, D.introduce); log(st, 'system', 'Customer Tasking Portal', 'AR-1842 received'); }
  function approve(st) {
    const n = st.stage, g = gateOf(st, n); if (!g) return;
    st.gate[n] = 'approved'; const at = iso(st.clock);
    g.who.forEach((k) => { const p = D.people[D.personKeys[k]]; log(st, 'approval', p.name + ' · ' + p.role, 'Approved: ' + g.label + ' [' + g.version + ']'); });
    apply(st.world, g.approve);
    st.clock += g.execSec * 1000; clampClock(st);
    log(st, 'execution', 'Meridian systems', g.exec); st.executed[n] = { approvedAt: at, executedAt: iso(st.clock) };
  }
  function reject(st) {
    const n = st.stage, g = gateOf(st, n); if (!g) return;
    st.gate[n] = 'rejected'; st.etaBefore = clone(st.world.eta); const p = D.people[D.personKeys[g.who[0]]];
    log(st, 'rejection', p.name + ' · ' + p.role, 'Rejected: ' + g.label); apply(st.world, g.reject);
  }
  function reconsider(st) { const n = st.stage; if (st.gate[n] !== 'rejected') return; st.gate[n] = 'pending'; if (st.etaBefore) st.world.eta = st.etaBefore; st.etaBefore = null; log(st, 'system', 'Operator', 'Decision reopened'); }

  function canNext(st) {
    const s = stageDef(st.stage);
    if (st.stage >= D.stages.length - 1) return false;
    if (s.requires === 'introduced' && !st.introduced) return false;
    if (s.gate && st.gate[st.stage] !== 'approved') return false;
    return true;
  }
  function reduce(st, a) {
    const n = st.stage, s = stageDef(n);
    switch (a.a) {
      case 'init': Object.assign(st, blank()); enter(st, 0); break;
      case 'introduce': if (n === 1 || n === 0) introduce(st); break;
      case 'run': if (s.agent && st.run[n] === 'idle') { st.run[n] = 'running'; log(st, 'agent', D.agents[s.agent].name, 'Investigation started'); } break;
      case 'reveal': if (s.agent && st.run[n] !== 'done') { st.run[n] = 'done'; log(st, 'recommendation', D.agents[s.agent].name, D.runs[n].rec.title + ' — recommendation (not yet approved)'); } break;
      case 'approve': if (st.gate[n] === 'pending' && st.run[n] === 'done') approve(st); break;
      case 'reject': if (st.gate[n] === 'pending' && st.run[n] === 'done') reject(st); break;
      case 'reconsider': reconsider(st); break;
      case 'next': if (canNext(st)) enter(st, n + 1); break;
      case 'goto': {
        const target = Math.max(0, Math.min(D.stages.length - 1, a.n));
        Object.assign(st, blank()); enter(st, 0);
        for (let k = 0; k < target; k++) {
          if (k === 0) introduce(st);
          const sk = stageDef(st.stage);
          if (sk.agent) { st.run[st.stage] = 'running'; reduce(st, { a: 'reveal' }); }
          else st.run[st.stage] = 'done';
          if (sk.gate) approve(st);
          enter(st, st.stage + 1);
        }
        break;
      }
      case 'clock': st.clock = a.set != null ? ms(a.set) : st.clock + a.adv * 1000; clampClock(st); break;
      default: throw new Error('Unknown action ' + a.a);
    }
    if (a.a === 'introduce' && st.introduced && st.stage <= 1) { while (st.stage < 2) enter(st, st.stage + 1); }
    const cs = stageDef(st.stage);
    if (a.a !== 'goto' && st.introduced && cs.agent && /intake|downlink|delivery/i.test(cs.agent) && st.run[st.stage] === 'idle') { st.run[st.stage] = 'running'; log(st, 'agent', D.agents[cs.agent].name, 'Investigation started (event-triggered: ' + (cs.agent === 'intake' ? 'new request received' : 'upstream stage completed') + ')'); }
    return st;
  }
  function replay(actions) { const st = blank(); enter(st, 0); actions.forEach((a) => reduce(st, a)); return st; }

  const Store = { actions: [], state: null, subs: [] };
  Store.dispatch = function (a) {
    const last = Store.actions[Store.actions.length - 1];
    if (a.a === 'clock' && a.adv != null && last && last.a === 'clock' && last.adv != null) last.adv += a.adv; else Store.actions.push(a);
    Store.state = replay(Store.actions); Store.subs.forEach((f) => f(Store.state, a));
  };
  Store.reset = function () { Store.actions = []; Store.state = replay([]); Store.subs.forEach((f) => f(Store.state, { a: 'reset' })); };
  Store.on = (f) => Store.subs.push(f);
  Store.init = () => { Store.state = replay([]); };

  window.MD_ENGINE = { Store, replay, canNext, stageDef, gateOf, ms, iso, find };
})();
