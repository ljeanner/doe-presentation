/* Backlog impact and plain-language summary for each stage (scenario data, editable without touching the UI).
   kind: change | protected | none | alert */
(function () {
  const D = window.MD_DATA;
  D.impact = {
    2: {
      plain: { situation: 'A new Emergency request has arrived. Nothing can be planned until it is qualified.', agent: 'Identified the customer in CRM, confirmed its contract and SLA, checked that the requested area is authorised for it, and verified the request is complete.', result: 'AR-1842 is ready to enter the planning backlog once the operator confirms export screening.' },
      rows: [
        { id: 'AR-1842', what: 'Wildfire — Attica', before: 'Intake · pending validation', after: 'Planning backlog · first estimate 15:14 UTC', kind: 'change' },
        { id: 'AR-1843 → AR-1847', what: '5 other requests in intake', before: 'Waiting for the operator', after: 'Unchanged — about 12 min of operator time freed for them', kind: 'none' }
      ]
    },
    3: {
      plain: { situation: 'AR-1842 competes with scheduled customer work for satellite OPT-01 and for the Svalbard station.', agent: 'Compared three arbitration options and chose the one that touches no protected commitment.', result: 'AR-1842 goes to rank 1. Defence and Civil Protection work stays untouched; one low-impact pass move is pre-agreed for later.' },
      rows: [
        { id: 'AR-1842', what: 'Wildfire — Attica', before: 'One of 26 requests, standard order', after: 'Rank 1 · Emergency', kind: 'change' },
        { id: 'AR-1739', what: 'Defence · OPT-01 14:29', before: 'Protected commitment', after: 'Unchanged — protected', kind: 'protected' },
        { id: 'AR-1837', what: 'Civil IT · SAR-03 14:38', before: 'Protected commitment', after: 'Unchanged — protected', kind: 'protected' },
        { id: 'AR-1838', what: 'Maritime · Svalbard pass 15:24', before: 'Scheduled', after: 'Pass move pre-agreed (not executed) — deadline 20:00 not at risk', kind: 'alert' },
        { id: 'AR-1834 · AR-1835 · AR-1836', what: 'Planning backlog', before: 'Ranked by deadline', after: 'Each pushed down one position behind AR-1842', kind: 'change' }
      ]
    },
    4: {
      plain: { situation: 'Six observation opportunities exist over Attica, but not all respect the optical product rules.', agent: 'Screened each opportunity for cloud, angle and conflicts, picked OPP-7712 and kept OPP-7713 as a standby.', result: 'The mission plan now holds an acquisition at 14:30 plus a contingency at 15:20 and books the Svalbard contacts.' },
      rows: [
        { id: 'AR-1842', what: 'Mission plan', before: 'No acquisition', after: 'OPT-02 at 14:30 · standby OPT-14 at 15:20 · Svalbard 14:36:42', kind: 'change' },
        { id: 'AR-1739', what: 'Defence · OPT-01 14:29', before: 'Protected commitment', after: 'Unchanged — OPP-7710 rejected (protected conflict)', kind: 'protected' },
        { id: 'AR-1840 · AR-1841', what: 'OPT-10 / OPT-11', before: 'Scheduled 15:28 / 15:43', after: 'Unchanged', kind: 'none' },
        { id: 'AR-1838', what: 'Svalbard pass GP-BG-3 15:24', before: 'Scheduled', after: 'Overlaps the standby contact — flagged, resolved by the pre-agreed move', kind: 'alert' }
      ]
    },
    5: {
      plain: { situation: 'The plan is approved but nothing flies until commands are released.', agent: 'No agent here, by design. Deterministic checks, then a human decision.', result: 'The acquisition at 14:30 becomes executable once the supervisor releases the command plan.' },
      rows: [
        { id: 'AR-1842', what: 'Command plan CP-20260714-021', before: 'Checks pending', after: 'Released before the 14:25:00 upload window', kind: 'change' },
        { id: 'Other requests', what: 'Whole backlog', before: '—', after: 'No other request affected', kind: 'none' }
      ]
    },
    6: {
      plain: { situation: 'OPT-02 has acquired the scene. The data must reach Svalbard, then wait in the processing queue.', agent: 'Confirmed the pass, spotted the zero link margin and proposed an emergency lane in the processing queue.', result: 'AR-1842 jumps ahead in the queue. One routine job slips by 13 minutes with no SLA impact.' },
      rows: [
        { id: 'AR-1842', what: 'Processing queue', before: 'Starts 14:56 · delivery 15:14', after: 'Starts 14:51 · delivery 15:09', kind: 'change' },
        { id: 'AR-1821', what: 'Irrigation · AgriCo (deadline 22:00)', before: 'Processing 14:51–15:04', after: 'Processing 15:04–15:17 (+13 min) · SLA unaffected', kind: 'alert' },
        { id: 'AR-1811 · AR-1815', what: 'Queued jobs', before: '14:41 / 14:46', after: 'Unchanged', kind: 'none' }
      ]
    },
    7: {
      plain: { situation: 'The first image is back. Measured cloud cover is 82 % against a 12 % forecast.', agent: 'Detected that only 18 % of the area is usable, refused to publish and triggered a recovery request.', result: 'The 15:09 delivery is cancelled. The customer is not sent a useless map, and recovery planning starts.' },
      rows: [
        { id: 'AR-1842', what: 'Product EO-2026-88291', before: 'Delivery planned 15:09', after: 'Quality hold · recovery pending', kind: 'alert' },
        { id: 'AR-1842', what: 'Processing queue slot', before: '14:51–15:04 reserved', after: 'Released', kind: 'change' },
        { id: 'AR-1821', what: 'Irrigation job', before: 'Processing 15:04', after: 'Unchanged (15:04)', kind: 'none' }
      ]
    },
    8: {
      plain: { situation: 'A same-day second attempt is only possible because a standby was prepared at stage 4.', agent: 'Activated the standby opportunity, refreshed the weather nowcast and prepared the Svalbard pass swap.', result: 'New acquisition at 15:20 with delivery at 15:52 UTC, before the 18:00 deadline. One maritime pass moves by 25 minutes.' },
      rows: [
        { id: 'AR-1842', what: 'Mission plan v1 → v2', before: 'OPT-02 14:30 (failed quality)', after: 'OPT-14 at 15:20 · delivery 15:52 UTC (2 h 08 margin)', kind: 'change' },
        { id: 'AR-1838', what: 'Svalbard pass GP-BG-3', before: '15:24–15:34', after: '15:40–15:50 (+25 min) · deadline 20:00 not at risk', kind: 'alert' },
        { id: 'AR-1739 · AR-1837', what: 'Protected commitments', before: 'Protected', after: 'Unchanged — protected', kind: 'protected' }
      ]
    },
    9: {
      plain: { situation: 'OPT-14 has acquired the second image. Its data must reach Svalbard and be processed.', agent: 'Confirmed contact at 15:26:42 and reserved a processing slot.', result: 'Processing starts at 15:34:42. No other request is displaced: the queue is free at that time.' },
      rows: [
        { id: 'AR-1842', what: 'Processing queue', before: 'No slot', after: '15:34:42–15:47:42 reserved', kind: 'change' },
        { id: 'AR-1838', what: 'Svalbard pass GP-BG-3', before: 'Moved to 15:40', after: 'Unchanged — no conflict with GP-99186', kind: 'none' }
      ]
    },
    10: {
      plain: { situation: 'The second image passes quality control. The customer is waiting.', agent: 'Checked recipient, licence and export rights, prepared the delivery and the SLA assessment.', result: 'Delivered at 15:52 UTC, SLA met with a 2 h 08 margin. On the manual path the delivery would have slipped to the next day.' },
      rows: [
        { id: 'AR-1842', what: 'Delivery DEL-44183', before: 'Quality passed', after: 'Delivered 15:52 UTC · SLA met (2 h 08 margin)', kind: 'change' },
        { id: 'Backlog', what: 'Active requests', before: 'AR-1842 active', after: 'AR-1842 closed — the rest of the backlog runs as scheduled', kind: 'none' }
      ]
    }
  };
})();
