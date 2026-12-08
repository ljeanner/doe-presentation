/* Meridian standalone demo — lifecycle: stages, predefined agent outputs, human gates and state effects.
   Effects are declarative: { op:'set'|'push', path:'requests[AR-1842].stages.intake', value:{...} }.
   Edit wording, times and numbers here; keep identifiers consistent with 02-baseline.js. */
(function () {
  const D = window.MD_DATA, T = D.T;
  const S = (v, s) => ({ v, s }); // tracker value + state (done|current|idle)
  const ST = (k, v, s) => ({ op: 'set', path: 'requests[AR-1842].stages.' + k, value: S(v, s) });
  const REQ = (f, v) => ({ op: 'set', path: 'requests[AR-1842].' + f, value: v });
  const ETA = (label, margin, tone, basis) => ({ op: 'set', path: 'eta', value: { label, margin, tone, basis } });
  const RES = (id, f, v) => ({ op: 'set', path: 'reservations[' + id + '].' + f, value: v });

  D.initialStages = {
    intake: S('Not submitted', 'idle'), acquisitionPlanning: S('Not eligible', 'idle'), downlinkPlanning: S('Not eligible', 'idle'),
    operationalApproval: S('Not eligible', 'idle'), acquisitionExecution: S('Not started', 'idle'), dataReception: S('Not scheduled', 'idle'),
    processingQc: S('Not eligible', 'idle'), delivery: S('Not eligible', 'idle')
  };
  D.initialEta = { label: '—', margin: '', tone: 'idle', basis: 'No active urgent request' };
  D.manualEtaAll = { label: '15 Jul 14:00 UTC', margin: '20 h late', tone: 'bad', basis: 'Manual path: retry on next eligible opportunity OPP-7714' };

  D.introduce = [
    REQ('hidden', false),
    ST('intake', 'Pending validation', 'current'),
    ETA('Pending qualification', '', 'warn', 'Request received 14:00:30 UTC — delivery target before 18:00 UTC'),
    { op: 'push', path: 'events', value: { t: T('14:00:30'), actor: 'Customer Tasking Portal', text: 'AR-1842 received — Wildfire observation, Attica (Greek Civil Protection, Emergency)', ref: 'AR-1842' } }
  ];

  const personKeys = { op: 'taskingOperator', pl: 'planner', sup: 'supervisor', mc: 'mcSupervisor', gr: 'groundOperator', pd: 'pdgs', dm: 'delivery' };
  D.personKeys = personKeys;

  D.gates = {
    G1: { label: 'Confirm export screening and accept AR-1842', who: ['op'], version: 'CMP-1842 · intake v1', exec: 'Request accepted into the planning backlog', execSec: 4,
      approve: [ST('intake', 'Approved', 'done'), ST('acquisitionPlanning', 'To plan', 'current'), REQ('phase', 'planning'), ETA('15:14 UTC', '2 h 46 margin', 'good', 'Preliminary estimate — standard plan, normal queue'), { op: 'push', path: 'events', value: { t: T('14:04:30'), actor: 'Tasking Desk', text: 'AR-1842 accepted — export screening confirmed by E. Rossi', ref: 'AR-1842' } }],
      reject: [ST('intake', 'Information requested', 'current'), ETA('On hold', 'SLA at risk', 'bad', 'Intake returned to customer for export-screening information')] },
    G2: { label: 'Approve arbitration option A and the Svalbard pass pre-agreement', who: ['op', 'sup'], version: 'Arbitration ARB-1842 · option A', exec: 'Priority recorded; AR-1838 pass move pre-agreed (not yet executed)', execSec: 6,
      approve: [REQ('prio', 'Emergency'), REQ('rank', 1), RES('GP-BG-3', 'state', 'Move pre-agreed'), RES('GP-BG-3', 'note', 'Pre-agreed 15:40–15:50 if contingency is activated · reason: Emergency re-acquisition'), { op: 'push', path: 'events', value: { t: T('14:11:00'), actor: 'Tasking Desk', text: 'Arbitration option A approved — AR-1739 and AR-1837 protected', ref: 'AR-1842' } }],
      reject: [ETA('Pending arbitration', 'SLA at risk', 'bad', 'No priority decision — request waits behind scheduled work')] },
    G3: { label: 'Approve acquisition plan v1 (primary OPP-7712 + standby OPP-7713)', who: ['pl', 'sup'], version: 'MP-20260714-042 · v1', exec: 'Acquisition plan reserved; Svalbard contact booked (GP-99182) and standby held (GP-99186)', execSec: 8,
      approve: [ST('acquisitionPlanning', 'Scheduled', 'done'), ST('downlinkPlanning', 'Scheduled', 'done'), ST('operationalApproval', 'Checks pending', 'current'), REQ('sat', 'OPT-02'), REQ('acq', T('14:30')), REQ('station', 'gs-norway'), REQ('phase', 'scheduled'), REQ('planVersion', 'v1'),
        { op: 'push', path: 'reservations', value: { id: 'GP-99182', station: 'gs-norway', ant: 'ANT-01', sat: 'OPT-02', start: T('14:36:42'), end: T('14:39:42'), req: 'AR-1842', state: 'Reserved', rate: '400 Mbps' } },
        { op: 'push', path: 'reservations', value: { id: 'GP-99186', station: 'gs-norway', ant: 'ANT-01', sat: 'OPT-14', start: T('15:26:42'), end: T('15:29:42'), req: 'AR-1842', state: 'Held (standby)', rate: '400 Mbps', note: 'Overlaps GP-BG-3 — resolved by pre-agreed move' } },
        { op: 'push', path: 'missions', value: { id: 'AR-1842', sat: 'OPT-02', start: T('14:30:00'), end: T('14:30:38'), kind: 'urgent' } },
        ETA('15:14 UTC', '2 h 46 margin', 'good', 'Acquisition 14:30 · downlink 14:39:42 · processing queue free 14:56'), { op: 'push', path: 'events', value: { t: T('14:19:00'), actor: 'OrbitPlanner', text: 'Plan v1 approved — OPP-7712 / OPT-02 at 14:30:00, standby OPP-7713', ref: 'AR-1842' } }],
      reject: [ETA('Pending planning', 'SLA at risk', 'bad', 'Plan not approved — opportunity at 14:30 will be missed')] },
    G4: { label: 'Authorize and release command plan CP-20260714-021', who: ['mc'], version: 'CP-20260714-021 · plan v1', exec: 'TT&C upload 14:25:00–14:25:30 completed; plan released', execSec: 10,
      approve: [ST('operationalApproval', 'Released', 'done'), ST('acquisitionExecution', 'Awaiting command upload', 'current'), { op: 'push', path: 'events', value: { t: T('14:22:00'), actor: 'MissionControl', text: 'Command plan CP-20260714-021 released by A. Greco (plan v1)', ref: 'AR-1842' } }],
      reject: [ETA('Release withheld', 'SLA at risk', 'bad', 'Command plan not released before 14:25:00 UTC upload window')] },
    G5: { label: 'Confirm Svalbard contact and processing priority lane', who: ['gr'], version: 'GP-99182 · queue PDGS-OPT-01 rev. 14:39', exec: 'Contact confirmed; AR-1842 queued from 14:51; AR-1821 shifted to 15:04', execSec: 5,
      approve: [RES('GP-99182', 'state', 'Confirmed'), ST('processingQc', 'Queued', 'current'), ETA('15:09 UTC', '2 h 51 margin', 'good', 'Priority lane: processing starts 14:51 instead of 14:56'),
        { op: 'set', path: 'queue[AR-1821].start', value: T('15:04') }, { op: 'set', path: 'queue[AR-1821].end', value: T('15:17') },
        { op: 'push', path: 'queue', value: { id: 'AR-1842', start: T('14:51'), end: T('15:04'), note: 'Wildfire — Attica (Emergency priority lane)' } }],
      reject: [ETA('15:14 UTC', '2 h 46 margin', 'good', 'Standard queue: processing starts 14:56')] },
    G6: { label: 'Place AR-1842 on quality hold and open re-acquisition', who: ['pd'], version: 'QA-JOB-8821 · RAW-66291', exec: 'Product EO-2026-88291 withheld; re-acquisition request raised to OrbitPlanner', execSec: 4,
      approve: [ST('processingQc', 'Quality hold', 'current'), ST('delivery', 'Not eligible', 'idle'), ETA('Recovery pending', 'Same-day window under review', 'warn', 'First image failed quality control — recovery plan requested'), { op: 'push', path: 'events', value: { t: T('15:06:30'), actor: 'GeoFactory', text: 'Quality gate FAILED — usable coverage 18 % (< 95 %); product withheld', ref: 'AR-1842' } }],
      reject: [ETA('15 Jul 14:00 UTC', '20 h late', 'bad', 'Manual re-check, new request and next-day opportunity OPP-7714')] },
    G7: { label: 'Approve plan v2 (OPP-7713) and re-authorize command plan CP-20260714-022', who: ['pl', 'mc'], version: 'MP-20260714-042 · v2 / CP-20260714-022', exec: 'Plan v2 active; GP-BG-3 moved to 15:40; GP-99186 reserved; command plan re-released', execSec: 9,
      approve: [REQ('planVersion', 'v2'), REQ('sat', 'OPT-14'), REQ('acq', T('15:20')), ST('acquisitionPlanning', 'Scheduled', 'done'), ST('downlinkPlanning', 'Scheduled', 'done'), ST('operationalApproval', 'Released', 'done'), ST('acquisitionExecution', 'Awaiting command upload', 'current'), ST('dataReception', 'Not scheduled', 'idle'), ST('processingQc', 'Quality hold', 'idle'),
        RES('GP-BG-3', 'start', T('15:40')), RES('GP-BG-3', 'end', T('15:50')), RES('GP-BG-3', 'state', 'Moved (agreed)'), RES('GP-99186', 'state', 'Reserved'), RES('GP-99186', 'note', 'Conflict cleared'),
        { op: 'set', path: 'missions[AR-1842].sat', value: 'OPT-14' }, { op: 'set', path: 'missions[AR-1842].start', value: T('15:20:00') }, { op: 'set', path: 'missions[AR-1842].end', value: T('15:20:38') },
        { op: 'set', path: 'plan.version', value: 'v2' },
        ETA('15:52 UTC', '2 h 08 margin', 'good', 'Acquisition 15:20 · downlink 15:29:42 · processing 15:34:42'), { op: 'push', path: 'events', value: { t: T('15:18:00'), actor: 'OrbitPlanner', text: 'Plan v2 approved — OPP-7713 / OPT-14 at 15:20:00; command plan CP-20260714-022 re-released', ref: 'AR-1842' } }],
      reject: [ETA('15 Jul 14:00 UTC', '20 h late', 'bad', 'Contingency declined — next eligible opportunity OPP-7714 (15 Jul 12:50 UTC)')] },
    G8: { label: 'Confirm Svalbard contact GP-99186 and processing slot', who: ['gr'], version: 'GP-99186 · queue PDGS-OPT-01', exec: 'Contact confirmed; processing slot 15:34:42 reserved', execSec: 5,
      approve: [RES('GP-99186', 'state', 'Confirmed'), ST('processingQc', 'Queued', 'current'), { op: 'push', path: 'queue', value: { id: 'AR-1842', start: T('15:34:42'), end: T('15:47:42'), note: 'Wildfire — Attica, second image (Emergency)' } }, ETA('15:52 UTC', '2 h 08 margin', 'good', 'Downlink end 15:29:42 + 5 min handoff + 13 min processing + 5 min delivery')],
      reject: [ETA('Pending downlink', 'SLA at risk', 'bad', 'Contact not confirmed')] },
    G9: { label: 'Approve publication and delivery to Greek Civil Protection', who: ['dm'], version: 'EO-2026-88292 · DEL-44183', exec: 'Product published and delivered; customer notified', execSec: 6,
      approve: [ST('processingQc', 'Approved', 'done'), ST('delivery', 'Delivered', 'done'), REQ('phase', 'delivered'), ETA('Delivered 15:52 UTC', 'SLA met · 2 h 08 margin', 'good', 'Delivery DEL-44183 to Greek Civil Protection'), { op: 'push', path: 'events', value: { t: T('15:52:00'), actor: 'GeoFactory', text: 'EO-2026-88292 delivered (DEL-44183) — SLA-GR-EMERGENCY met', ref: 'AR-1842' } }],
      reject: [ETA('Delivery withheld', 'SLA at risk', 'bad', 'Product approved but not published')] }
  };

  D.stages = [
    { id: 0, key: 'normal', title: 'Normal operations', app: 'occ', view: 'list', agent: null, gate: null, t0: T('14:00:00'), t1: T('14:00:30'),
      talk: { what: 'Meridian is running a normal afternoon: 25 requests in the pipeline, six scheduled acquisitions, five jobs in the processing queue.', agent: 'None yet — this is the baseline operators know.', contribution: 'Context: committed work (AR-1739, AR-1837 protected), 27 nominal satellites, 4 antennas on 3 stations.', decision: 'None.', downstream: 'Everything the urgent request will touch is visible here: backlog, schedule, antennas, queue.' } },
    { id: 1, key: 'request', title: 'Urgent request received', app: 'tasking', view: 'list', agent: null, gate: null, requires: 'introduced', t0: T('14:00:30'), t1: T('14:00:40'),
      talk: { what: 'Greek Civil Protection submits AR-1842 — wildfire observation over Attica, delivery before 18:00 UTC.', agent: 'None — the request lands in the Tasking Desk backlog.', contribution: 'The operator sees a new Emergency request competing with 25 others.', decision: 'Open the request and qualify it.', downstream: 'Starts the four-hour SLA clock.' } },
    { id: 2, key: 'intake', title: 'Request qualification', app: 'tasking', view: 'detail', tab: 'validation', agent: 'intake', gate: 'G1', t0: T('14:00:40'), t1: T('14:05:00'),
      talk: { what: 'The request must be qualified before any capacity is committed.', agent: 'Tasking Intake Agent (L4).', contribution: 'Runs the five checks in parallel from CRM and SharePoint instead of the operator opening each source.', decision: 'Operator confirms the export-screening result (status: review) and accepts.', downstream: 'Releases AR-1842 to planning and gives a first delivery estimate.' } },
    { id: 3, key: 'priority', title: 'Backlog triage & priority negotiation', app: 'tasking', view: 'detail', tab: 'priority', agent: 'priority', gate: 'G2', t0: T('14:06:00'), t1: T('14:12:00'),
      talk: { what: 'An emergency request competes with committed work for OPT-01 and for Svalbard capacity.', agent: 'Priority Negotiation Agent (L3).', contribution: 'Compares three arbitration options, protects Defence and Civil Protection work, and pre-negotiates a low-impact pass move for later.', decision: 'Operator and supervisor choose option A.', downstream: 'AR-1842 ranks first; no protected commitment is touched.' } },
    { id: 4, key: 'planning', title: 'Acquisition planning', app: 'planner', view: 'detail', agent: 'planning', gate: 'G3', t0: T('14:13:00'), t1: T('14:20:00'),
      talk: { what: 'Six observation opportunities exist; only some satisfy the optical product rules.', agent: 'Acquisition Planning Agent (L3).', contribution: 'Screens each opportunity, selects OPP-7712 and prepares a standby contingency, OPP-7713, in the plan.', decision: 'Mission planner and supervisor approve plan v1.', downstream: 'Books the Svalbard contact; delivery estimate 15:14 UTC.' } },
    { id: 5, key: 'release', title: 'Command authorization & release', app: 'control', view: 'detail', agent: null, gate: 'G4', t0: T('14:21:00'), t1: T('14:25:00'),
      talk: { what: 'MissionControl alone approves and releases commands. There is no sixth agent.', agent: 'None by design — deterministic validation outside the LLM, then a human decision.', contribution: 'Shows how agent recommendations stop at the safety boundary.', decision: 'Authorized supervisor releases CP-20260714-021 before the 14:25:00 upload.', downstream: 'Acquisition at 14:30:00 becomes executable.' } },
    { id: 6, key: 'downlink', title: 'Acquisition, downlink & processing queue', app: 'ground', view: 'detail', agent: 'downlink', gate: 'G5', t0: T('14:30:40'), t1: T('14:50:00'),
      talk: { what: 'OPT-02 has acquired the Attica scene; data will reach Svalbard at 14:36:42.', agent: 'Downlink & Processing Agent (L4).', contribution: 'Confirms the pass, spots the 0 % link margin, and proposes a priority lane in the processing queue.', decision: 'Ground operator confirms the lane (AR-1821 slips 13 min, no SLA impact).', downstream: 'Delivery estimate improves from 15:14 to 15:09.' } },
    { id: 7, key: 'quality', title: 'Quality gate', app: 'production', view: 'detail', agent: 'delivery', gate: 'G6', t0: T('15:04:00'), t1: T('15:08:00'),
      talk: { what: 'Measured cloud cover is 82 % against a 12 % forecast; usable coverage is 18 %.', agent: 'Product Delivery Agent (L4).', contribution: 'Detects the failure at the quality gate, refuses to publish and triggers a recovery request instead of delivering a useless product.', decision: 'Geospatial operator confirms the quality hold.', downstream: 'Original 15:09 delivery is cancelled; the recovery path starts.' } },
    { id: 8, key: 'recovery', title: 'Recovery planning', app: 'planner', view: 'detail', agent: 'planning', gate: 'G7', t0: T('15:10:00'), t1: T('15:19:00'),
      talk: { what: 'A same-day second attempt is possible only if capacity was prepared in advance.', agent: 'Acquisition Planning Agent (L3).', contribution: 'Activates the standby OPP-7713 (OPT-14, 15:20) with a refreshed weather nowcast.', decision: 'Planner approves plan v2; MissionControl re-authorizes the command plan.', downstream: 'New delivery estimate 15:52 UTC, before the 18:00 deadline.' } },
    { id: 9, key: 'downlink2', title: 'Second downlink & processing', app: 'ground', view: 'detail', agent: 'downlink', gate: 'G8', t0: T('15:20:38'), t1: T('15:30:00'),
      talk: { what: 'OPT-14 has acquired the second image.', agent: 'Downlink & Processing Agent (L4).', contribution: 'Confirms contact 15:26:42 and reserves the processing slot.', decision: 'Ground operator confirms.', downstream: 'Processing starts 15:34:42.' } },
    { id: 10, key: 'delivery', title: 'Delivery & SLA assessment', app: 'production', view: 'detail', agent: 'delivery', gate: 'G9', t0: T('15:48:00'), t1: T('15:53:00'),
      talk: { what: 'The second image passes quality control.', agent: 'Product Delivery Agent (L4).', contribution: 'Checks recipient, licence and export rights, prepares the delivery message and the SLA assessment.', decision: 'Delivery manager approves publication.', downstream: 'SLA met with 2 h 08 margin versus a 20 h delay on the manual path.' } }
  ];

  const step = (tool, call, result) => ({ tool, call, result });
  D.runs = {
    2: {
      manual: { minutes: 12, steps: ['Open CRM and check the customer contract and entitlement', 'Search SharePoint for the intake procedure and compliance guideline', 'Check area of interest, product parameters and UTC deadline', 'Verify licence and export screening, then record the decision'] },
      steps: [
        step('meridian-crm', 'get_customer_context("CUST-GR-CIVPROT")', 'Contract CONTRACT-GR-EMERGENCY active · Emergency tier · licence LIC-GR-CIVPROT'),
        step('SharePoint', 'tasking-intake-procedure-v1.docx', 'Procedure located: emergency intake, 5 mandatory checks'),
        step('Rules engine', 'validate_request("AR-1842")', 'AOI-ATTICA-01 · optical · ≤ 0.5 m · cloud ≤ 20 % · coverage ≥ 95 % · deadline 18:00 UTC'),
        step('Export screening', 'screen("CMP-1842")', 'Status: review — person confirmation required')
      ],
      checks: [['Customer identified', 'Pass', 'Greek Civil Protection (CUST-GR-CIVPROT) — active account, requester is an authorised user'], ['Contract', 'Pass', 'CONTRACT-GR-EMERGENCY — Emergency tier, valid, emergency tasking included'], ['SLA', 'Pass', 'SLA-GR-EMERGENCY · delivery within 4 h of acceptance · accepting intake does not guarantee feasibility'], ['Authorised area', 'Pass', 'AOI-ATTICA-01 (Greece) is inside the customer’s authorised zones — LIC-GR-CIVPROT, civil-protection use'], ['Request complete', 'Pass', 'Optical product, ≤ 0.5 m, cloud ≤ 20 %, coverage ≥ 95 %, UTC deadline 18:00 present'], ['Export screening', 'Review', 'CMP-1842 · person confirmation required before acceptance']],
      constraints: ['Export screening must be confirmed by a person', 'Intake acceptance does not guarantee delivery', 'Emergency SLA: delivery before 18:00 UTC'],
      rec: { title: 'Accept AR-1842 after export-screening confirmation', body: 'The customer is identified, its Emergency contract and 4 h SLA apply, and the requested area is one it is authorised to image. Only export screening is flagged for review. Recommend acceptance with Emergency priority.' },
      impact: { title: 'Impact on request and backlog', rows: [['Intake queue', '5 awaiting validation · AR-1842 pending', '5 awaiting validation · AR-1842 accepted'], ['Qualification time', '≈ 12 min (manual)', '≈ 4 min'], ['Planning backlog', '3 ready for planning', '4 ready for planning (AR-1842 first)'], ['Delivery estimate', 'Unknown', '15:14 UTC (margin 2 h 46)']] },
      validation: 'Human validation required — export screening status “review”. The agent cannot accept the request on its own.' },
    3: {
      manual: { minutes: 25, steps: ['Review the scheduled commitments and customer tiers', 'Identify which satellites and antennas the request would displace', 'Call or email affected customer teams', 'Record the arbitration and update the backlog'] },
      steps: [
        step('meridian-reservations', 'list_reservations(window="14:00-18:00")', '7 reservations · OPT-01 committed to AR-1739 (protected) · SAR-03 committed to AR-1837 (protected)'),
        step('meridian-opportunities', 'list_opportunities("AOI-ATTICA-01")', '6 opportunities · OPP-7710 (OPT-01) conflicts with AR-1739'),
        step('Policy', 'arbitrate(AR-1842, [A,B,C])', 'A: OPT-02 · no displaced customer · B: OPT-01 · displaces Defence · C: pre-empt AR-1837'),
        step('meridian-reservations', 'evaluate_opportunity("GP-BG-3")', 'AR-1838 pass 15:24 → 15:40 keeps its 20:00 deadline — reservationCreated: false')
      ],
      options: [['A', 'Use OPT-02 at 14:30 — no protected work touched', 'Recommended'], ['B', 'Take OPT-01 at 14:29 — displaces AR-1739 (Defence, protected)', 'Second request'], ['C', 'Pre-empt AR-1837 flood follow-up for SAR assets', 'Discouraged']],
      constraints: ['AR-1739 (Defence) and AR-1837 (Civil Protection IT) are protected', 'Emergency priority does not pre-empt protected work', 'AgriCo AR-1732 rescheduling needs an explicit reason', 'AR-1838 must remain before 20:00 UTC'],
      rec: { title: 'Option A — OPT-02 at 14:30, with a pre-agreed AR-1838 pass move', body: 'Rank AR-1842 first without displacing any protected commitment. Pre-negotiate moving AR-1838’s Svalbard pass from 15:24 to 15:40 so a same-day contingency stays possible. The move executes only if the contingency is activated.' },
      impact: { title: 'Backlog before / after', rows: [['AR-1842 rank', 'Not ranked', '1'], ['AR-1739 · Defence (protected)', 'OPT-01 14:29', 'Unchanged'], ['AR-1837 · Civil Protection IT (protected)', 'SAR-03 14:38', 'Unchanged'], ['AR-1838 · Maritime', 'Pass 15:24–15:34', 'Pre-agreed move to 15:40–15:50 (deadline 20:00 unaffected)'], ['Delivery estimate', '15:14 UTC', '15:14 UTC']] },
      validation: 'Human validation required — operator and supervisor approve the arbitration (L3 agent proposes only).' },
    4: {
      manual: { minutes: 6, steps: ['Evaluate opportunities against optical rules (14:06)', 'Select candidate and validate (14:13–14:20)', 'Generate commands and book the antenna (14:21)', 'Release request to MissionControl (14:22)'] },
      steps: [
        step('meridian-opportunities', 'list_opportunities("AOI-ATTICA-01")', '6 candidates · weather issued 13:50 UTC, valid until 13:00 next day'),
        step('Planner rules', 'screen(OPP-7709..7714)', 'OPP-7712 eligible · OPP-7710 escalation · OPP-7709, 7711 rejected'),
        step('meridian-reservations', 'evaluate_opportunity("OPP-7712")', 'Coverage 98 % · 0.5 m · battery and storage within limits · reservationCreated: false'),
        step('meridian-opportunities', 'list_ground_stations()', 'Svalbard contact 14:36:42–14:39:42 · 400 Mbps · 9 GB · margin 0 %')
      ],
      constraints: ['Cloud ≤ 20 %, coverage ≥ 95 %, resolution ≤ 10 m', 'Battery ≥ 25 % after cost, storage ≥ 9 GB', 'OPT-01 protected (AR-1739); SAR-01 is not a contractual optical substitute', 'Forecast (12 %) must cover the acquisition window'],
      rec: { title: 'Plan v1 — primary OPP-7712 / OPT-02 at 14:30:00, standby OPP-7713 / OPT-14', body: 'OPP-7712 is the only eligible same-minute optical opportunity. Forecast cloud is 12 %. Stage a hot-standby contingency (OPP-7713, OPT-14, 15:20) and its Svalbard hold so a retry does not start from scratch if the first attempt fails.' },
      impact: { title: 'Mission plan MP-20260714-042 before / after', rows: [['Plan version', 'v0 · no Attica entry', 'v1 · OPP-7712 primary + OPP-7713 standby'], ['Satellite OPT-02', 'Available', 'Reserved 14:30:00–14:30:38'], ['Svalbard ANT-01', 'Free 14:36–14:40', 'GP-99182 reserved 14:36:42–14:39:42'], ['Standby hold', 'None', 'GP-99186 held 15:26:42 (pending GP-BG-3 move)'], ['Delivery estimate', 'Pending', '15:14 UTC (margin 2 h 46)']] },
      validation: 'Human validation required — planner and supervisor approve plan v1; MissionControl reviews the command plan next.' },
    5: {
      manual: { minutes: 3, steps: ['Engineering validation of command sequence', 'Supervisor approval of plan v1', 'Release authorization before the TT&C upload'] },
      steps: [],
      checks: [['Engineering validation', 'Pass', 'Deterministic check of CP-20260714-021 against OPT-02 state — outside the LLM'], ['Supervisor approval', 'Pending', 'Plan MP-20260714-042 v1 reviewed by A. Greco'], ['Release authorization', 'Pending', 'Required before TT&C upload 14:25:00–14:25:30']],
      constraints: ['MissionControl alone owns safety and command approval', 'Approval references exact plan version v1'],
      rec: null, impact: null,
      validation: 'Human decision — no agent recommendation here by design. Authorized supervisor releases before 14:25:00 UTC.' },
    6: {
      manual: { minutes: 8, steps: ['Confirm the Svalbard antenna reservation and contact window', 'Check link margin and data volume', 'Read the processing queue and estimate the start time', 'Decide whether the request can jump the queue'] },
      steps: [
        step('meridian-transfers', 'list_transfers("GP-99182")', 'Contact 14:36:42–14:39:42 · 9 GB at 400 Mbps · margin 0 %'),
        step('meridian-reservations', 'list_reservations("gs-norway")', 'ANT-01 free · ANT-02 busy with AR-1739 until 14:38:40'),
        step('PDGS-OPT-01', 'read_queue()', 'AR-1811 14:41 · AR-1815 14:46 · AR-1821 14:51 → free 14:56'),
        step('Policy', 'check_lane(AR-1842)', 'AR-1821 (AgriCo, deadline 22:00, standard) can slip 13 min without SLA impact · reserved batches are not pre-empted')
      ],
      constraints: ['Link margin is 0 % — a missed second of contact loses data', 'Priority lane must not pre-empt reserved batches', 'AR-1821 deadline 22:00 UTC leaves ample slack'],
      rec: { title: 'Confirm GP-99182 and move AR-1842 to the processing priority lane (14:51)', body: 'Data reception is expected 14:39:42. Starting processing at 14:51 instead of 14:56 saves 5 minutes. AR-1821 shifts from 14:51 to 15:04 with no SLA impact.' },
      impact: { title: 'Processing queue and delivery estimate before / after', rows: [['AR-1842 processing start', '14:56', '14:51'], ['AR-1821 processing start', '14:51', '15:04 (+13 min · deadline 22:00 unaffected)'], ['Delivery estimate', '15:14 UTC', '15:09 UTC (margin 2 h 51)']] },
      validation: 'Operator confirmation required — L4 agent acts within policy and informs; the lane change touches another customer’s job.' },
    7: {
      manual: { minutes: 20, steps: ['Open the product and inspect the cloud mask', 'Compare measured cloud against the forecast', 'Decide whether to publish or hold', 'Raise a replacement request manually'] },
      steps: [
        step('meridian-products', 'list_products("EO-2026-88291")', 'Product ready for review · job JOB-8821 · RAW-66291'),
        step('GeoFactory QC', 'cloud_smoke_mask("EO-2026-88291")', 'Measured cloud 82 % · smoke 38 % · forecast was 12 %'),
        step('Rules', 'coverage_check(min=95)', 'Usable coverage 18 % < 95 % → FAIL'),
        step('meridian-reviews', 'list_review_submissions("AR-1842")', 'No publication approval exists — product stays unpublished')
      ],
      qa: { cloud: '82 %', forecast: '12 %', smoke: '38 %', coverage: '18 %', verdict: 'FAIL' },
      constraints: ['Usable coverage must be ≥ 95 %', 'Products failing QC cannot be published', 'Weather forecast error is not predictable by the agent'],
      rec: { title: 'Quality hold — withhold EO-2026-88291 and open re-acquisition', body: 'The image is unusable for fire-impact mapping. Do not publish. Raise IMAGE_QUALITY_FAILED to OrbitPlanner and request a same-day replacement observation.' },
      impact: { title: 'Request and delivery before / after', rows: [['Product EO-2026-88291', 'Ready for review', 'Withheld — quality hold'], ['Delivery estimate', '15:09 UTC', 'Recovery pending'], ['Next stage', 'Delivery', 'Recovery planning (OrbitPlanner)']] },
      validation: 'Operator confirmation required — the agent flags and holds; a person confirms the quality decision.' },
    8: {
      manual: { minutes: 90, steps: ['Re-check weather and cloud forecast', 'Search new opportunities from scratch', 'Resolve reservation conflicts with other customers', 'Three-step approval and new command upload', 'Next eligible same-day pass is already lost'] },
      steps: [
        step('Weather nowcast', 'refresh(AOI-ATTICA-01)', 'Issued 15:10 UTC from measured cloud mask and front motion — cloud 9 % at 15:20'),
        step('meridian-opportunities', 'list_opportunities("AOI-ATTICA-01")', 'OPP-7713 OPT-14 15:20:00 · nominal · no commitments · coverage 97 %'),
        step('meridian-reservations', 'evaluate_opportunity("OPP-7713")', 'Svalbard ANT-01 15:26:42–15:29:42 conflicts GP-BG-3 → pre-agreed move to 15:40'),
        step('Planner rules', 'validate_plan(v2)', 'Battery, storage and resolution within limits · reservationCreated: false')
      ],
      constraints: ['OPT-15 is in maintenance; OPT-03 forecast cloud too high', 'GP-BG-3 move was pre-agreed with a stated reason', 'New command plan CP-20260714-022 needs MissionControl re-authorization'],
      rec: { title: 'Activate plan v2 — OPP-7713 / OPT-14 at 15:20:00, move GP-BG-3 to 15:40', body: 'The standby prepared at plan v1 makes a same-day second attempt feasible. Delivery is projected at 15:52 UTC, 2 h 08 before the deadline. The next-day OPP-7714 stays as a second fallback.' },
      impact: { title: 'Mission plan before / after', rows: [['Plan version', 'v1 · OPP-7712 failed quality control', 'v2 · OPP-7713 / OPT-14 at 15:20:00'], ['Svalbard ANT-01 15:24–15:34', 'GP-BG-3 (AR-1838)', 'GP-99186 (AR-1842) · GP-BG-3 moved to 15:40–15:50'], ['Delivery estimate', 'Recovery pending', '15:52 UTC (margin 2 h 08)'], ['Manual path', '15 Jul 14:00 UTC (20 h late)', 'Avoided']] },
      validation: 'Human validation required — planner approves plan v2, then MissionControl re-authorizes the new command plan.' },
    9: {
      manual: { minutes: 8, steps: ['Confirm the antenna reservation', 'Check link margin and data volume', 'Reserve the processing slot'] },
      steps: [
        step('meridian-transfers', 'list_transfers("GP-99186")', 'Contact 15:26:42–15:29:42 · 9 GB · 400 Mbps'),
        step('meridian-reservations', 'list_reservations("gs-norway")', 'ANT-01 reserved after GP-BG-3 move'),
        step('PDGS-OPT-01', 'read_queue()', 'Queue empty from 15:34:42')
      ],
      constraints: ['Handoff takes 5 min after downlink end', 'Processing takes 13 min', 'Delivery takes 5 min'],
      rec: { title: 'Confirm GP-99186 and reserve processing slot 15:34:42', body: 'Downlink ends 15:29:42; processing starts 15:34:42 and ends 15:47:42. Projected delivery 15:52 UTC.' },
      impact: { title: 'Delivery estimate', rows: [['Downlink end', '—', '15:29:42'], ['Processing slot', '—', '15:34:42–15:47:42'], ['Delivery estimate', '15:52 UTC', '15:52 UTC (margin 2 h 08)']] },
      validation: 'Operator confirmation required.' },
    10: {
      manual: { minutes: 15, steps: ['Review the product quality manually', 'Check recipient, licence and export rights', 'Write the delivery message', 'Assess the SLA'] },
      steps: [
        step('GeoFactory QC', 'cloud_smoke_mask("EO-2026-88292")', 'Measured cloud 9 % · smoke 2 % · usable coverage 97 % → PASS'),
        step('meridian-crm', 'get_customer_context("CUST-GR-CIVPROT")', 'Recipient and licence LIC-GR-CIVPROT confirmed'),
        step('Export check', 'screen("EO-2026-88292")', 'Cleared under CMP-1842'),
        step('meridian-products', 'prepare_delivery("DEL-44183")', 'Delivery message drafted · SLA-GR-EMERGENCY margin 2 h 08')
      ],
      qa: { cloud: '9 %', forecast: '9 %', smoke: '2 %', coverage: '97 %', verdict: 'PASS' },
      constraints: ['Recipient, licence and export rights must be valid', 'Delivery before 18:00 UTC'],
      rec: { title: 'Publish EO-2026-88292 and deliver to Greek Civil Protection', body: 'Quality gate passed. Delivery estimate 15:52 UTC meets SLA-GR-EMERGENCY with 2 h 08 of margin. The first image (EO-2026-88291) remains withheld.' },
      impact: { title: 'SLA assessment', rows: [['Delivery', 'Recovery plan v2', '15:52 UTC'], ['SLA margin', '—', '2 h 08 before 18:00 UTC'], ['Manual path', '15 Jul 14:00 UTC', 'Avoided (20 h earlier)']] },
      validation: 'Human validation required — delivery manager approves publication.' }
  };
})();
