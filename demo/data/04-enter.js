/* Stage-entry effects (time-driven transitions that need no decision) and small patches. */
(function () {
  const D = window.MD_DATA, S = (v, s) => ({ v, s });
  const ST = (k, v, s) => ({ op: 'set', path: 'requests[AR-1842].stages.' + k, value: S(v, s) });
  const PH = (v) => ({ op: 'set', path: 'requests[AR-1842].phase', value: v });
  D.onEnter = {
    1: [],
    6: [ST('acquisitionExecution', 'Completed', 'done'), ST('dataReception', 'Expected', 'current'), PH('scheduled'),
      { op: 'push', path: 'events', value: { t: D.T('14:30:38'), actor: 'MissionControl', text: 'OPT-02 acquisition complete (38 s) — data expected at Svalbard 14:36:42', ref: 'AR-1842' } }],
    7: [ST('dataReception', 'Received', 'done'), ST('processingQc', 'Quality review', 'current'), PH('queued')],
    9: [ST('acquisitionExecution', 'Completed', 'done'), ST('dataReception', 'Expected', 'current'), ST('processingQc', 'Quality hold', 'idle'),
      { op: 'push', path: 'events', value: { t: D.T('15:20:38'), actor: 'MissionControl', text: 'OPT-14 acquisition complete (38 s) — data expected at Svalbard 15:26:42', ref: 'AR-1842' } }],
    10: [ST('dataReception', 'Received', 'done'), ST('processingQc', 'Quality review', 'current'), PH('queued')]
  };
  D.gates.G6.approve.push(PH('hold'));
  D.gates.G7.approve.push(PH('scheduled'));
  D.gates.G1.approve.push(ST('intake', 'Approved', 'done'));
})();
