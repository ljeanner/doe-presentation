/* Meridian standalone demo — operational baseline at 14 Jul 2026 14:00 UTC.
   Customers, 25-request backlog, fleet, ground network, reservations, processing queue,
   constraints and commitments. Synthetic data. Edit freely: the UI reads only this. */
(function () {
  const D = window.MD_DATA;
  const T = (hm, day) => '2026-07-' + (day === 1 ? '15' : '14') + 'T' + (hm.length === 5 ? hm + ':00' : hm) + 'Z';
  D.T = T;

  D.customers = {
    'CUST-GR-CIVPROT': { name: 'Greek Civil Protection', tier: 'Emergency', country: 'Greece' },
    'CUST-AGRICO': { name: 'AgriCo Europe', tier: 'Standard', country: 'Europe' },
    'CUST-DEFENCE': { name: 'Defence Operations', tier: 'Priority', country: 'Restricted' },
    'CUST-ATLAS': { name: 'Atlas Mapping', tier: 'Standard', country: 'Europe' },
    'CUST-MARITIME': { name: 'Mediterranean Maritime', tier: 'Priority', country: 'Europe' },
    'CUST-CIVIL-IT': { name: 'Italian Civil Protection', tier: 'Emergency', country: 'Italy' },
    'CUST-WATER': { name: 'Iberian Water Authority', tier: 'Priority', country: 'Spain' },
    'CUST-ENV': { name: 'European Habitat Observatory', tier: 'Standard', country: 'Europe' }
  };

  // phase: intake | planning | scheduled | queued | received | hold | publish | delivered
  // fields: id, cust, title, area, prio, sensor, deadline, phase, sat, acq, station, proc, protectedWork
  const R = (id, cust, title, area, prio, sensor, deadline, phase, sat, acq, station, proc, prot, sub) =>
    ({ id, cust, title, area, prio, sensor, deadline, phase, sat, acq, station, proc, protectedWork: !!prot, submitted: sub || null });
  D.requests = [
    R('AR-1732', 'CUST-AGRICO', 'Crop condition', 'Po Valley', 'Standard', 'Optical', T('01:00', 1), 'scheduled', 'OPT-05', T('15:23'), 'gs-spain', null, false),
    R('AR-1739', 'CUST-DEFENCE', 'Priority area collection', 'Eastern Mediterranean', 'High', 'Optical', T('23:30'), 'scheduled', 'OPT-01', T('14:29'), 'gs-norway', null, true),
    R('AR-1837', 'CUST-CIVIL-IT', 'River flood follow-up', 'Veneto', 'High', 'SAR', T('18:00'), 'scheduled', 'SAR-03', T('14:38'), 'gs-kenya', null, true),
    R('AR-1838', 'CUST-MARITIME', 'Shipping corridor', 'Adriatic', 'High', 'SAR', T('20:00'), 'scheduled', 'SAR-04', T('14:53'), 'gs-norway', null, false),
    R('AR-1840', 'CUST-ATLAS', 'Roadworks', 'Turin', 'Standard', 'Optical', T('12:00', 1), 'scheduled', 'OPT-10', T('15:28'), 'gs-norway', null, false),
    R('AR-1841', 'CUST-AGRICO', 'Vineyard water stress', 'Languedoc', 'Standard', 'Optical', T('14:00', 1), 'scheduled', 'OPT-11', T('15:43'), 'gs-kenya', null, false),
    R('AR-1843', 'CUST-CIVIL-IT', 'Flood extent update', 'Emilia-Romagna', 'High', 'SAR', T('17:00'), 'intake', null, null, null, null, false, T('13:56')),
    R('AR-1844', 'CUST-AGRICO', 'Harvest readiness', 'Tuscany', 'Standard', 'Optical', T('18:00', 1), 'intake', null, null, null, null, false, T('13:48')),
    R('AR-1845', 'CUST-WATER', 'Reservoir shoreline', 'Extremadura', 'High', 'Optical', T('20:00'), 'intake', null, null, null, null, false, T('13:41')),
    R('AR-1846', 'CUST-MARITIME', 'Port access', 'Genoa', 'Standard', 'SAR', T('10:00', 1), 'intake', null, null, null, null, false, T('13:33')),
    R('AR-1847', 'CUST-ENV', 'Wetland survey', 'Camargue', 'Standard', 'Optical', T('17:00', 1), 'intake', null, null, null, null, false, T('13:22')),
    R('AR-1834', 'CUST-ATLAS', 'Urban expansion', 'Naples', 'Standard', 'Optical', T('09:00', 1), 'planning', null, null, null, null, false),
    R('AR-1835', 'CUST-GR-CIVPROT', 'Coastal erosion', 'Peloponnese', 'Standard', 'Optical', T('16:00', 1), 'planning', null, null, null, null, false),
    R('AR-1836', 'CUST-WATER', 'Drought impact', 'Alentejo', 'High', 'Optical', T('22:00'), 'planning', null, null, null, null, false),
    R('AR-1801', 'CUST-ENV', 'Coastal habitat mosaic', 'Sardinia', 'Standard', 'Optical', T('19:00'), 'queued', 'OPT-12', T('13:10'), 'gs-norway', T('13:52'), false),
    R('AR-1804', 'CUST-MARITIME', 'Harbour approach', 'Valencia', 'Standard', 'SAR', T('21:00'), 'queued', 'SAR-05', T('13:15'), 'gs-spain', T('15:09'), false),
    R('AR-1811', 'CUST-ATLAS', 'Urban change', 'Lyon', 'Standard', 'Optical', T('20:30'), 'queued', 'OPT-06', T('13:00'), 'gs-norway', T('14:41'), false),
    R('AR-1815', 'CUST-MARITIME', 'Coastal monitoring', 'Sicily', 'Standard', 'SAR', T('21:00'), 'queued', 'SAR-02', T('13:05'), 'gs-norway', T('14:46'), false),
    R('AR-1821', 'CUST-AGRICO', 'Irrigation', 'Andalusia', 'Standard', 'Optical', T('22:00'), 'queued', 'OPT-07', T('13:10'), 'gs-spain', T('14:51'), false),
    R('AR-1808', 'CUST-AGRICO', 'Orchard condition', 'Murcia', 'Standard', 'Optical', T('11:00', 1), 'received', 'OPT-13', T('13:20'), 'gs-kenya', null, false),
    R('AR-1798', 'CUST-AGRICO', 'Orchard cloud review', 'Apulia', 'Standard', 'Optical', T('18:00'), 'hold', 'OPT-06', T('11:55'), 'gs-norway', T('12:18'), false),
    R('AR-1799', 'CUST-ATLAS', 'Bridge corridor orthomosaic', 'Rhône Valley', 'Standard', 'Optical', T('17:00'), 'publish', 'OPT-07', T('12:30'), 'gs-kenya', T('13:10'), false),
    R('AR-1826', 'CUST-GR-CIVPROT', 'Civil protection reference mosaic', 'Attica', 'Standard', 'Optical', T('13:10'), 'delivered', 'OPT-08', T('12:10'), 'gs-norway', null, false),
    R('AR-1830', 'CUST-ATLAS', 'Infrastructure survey', 'Marseille', 'Standard', 'Optical', T('13:25'), 'delivered', 'OPT-09', T('12:25'), 'gs-norway', null, false)
  ];

  // Area and product wording aligned with the Fabric request.snapshot events (meridian_events).
  const FAB = {
    'AR-1838': ['Adriatic Sea', 'SAR maritime image'], 'AR-1808': ['Murcia, Spain', 'Orchard health map'], 'AR-1837': ['Veneto, Italy', 'SAR flood extent map'],
    'AR-1841': ['Languedoc, France', 'Crop condition map'], 'AR-1836': ['Alentejo, Portugal', 'Vegetation stress map'], 'AR-1840': ['Turin, Italy', 'Optical infrastructure image'],
    'AR-1804': ['Valencia, Spain', 'SAR coastal image'], 'AR-1801': ['Sardinia, Italy', 'Optical habitat mosaic'], 'AR-1798': ['Apulia, Italy', 'Crop condition map'],
    'AR-1799': ['Rhône Valley, France', 'Optical infrastructure mosaic'], 'AR-1821': ['Andalusia, Spain', 'Analysis-ready imagery'], 'AR-1826': ['Attica, Greece', 'Optical reference mosaic'],
    'AR-1844': ['Tuscany, Italy', 'Crop maturity map'], 'AR-1835': ['Peloponnese, Greece', 'Optical shoreline map'], 'AR-1811': ['Lyon, France', 'Analysis-ready imagery'],
    'AR-1843': ['Emilia-Romagna, Italy', 'SAR flood extent map'], 'AR-1846': ['Genoa, Italy', 'SAR port activity image'], 'AR-1815': ['Sicily, Italy', 'Analysis-ready imagery'],
    'AR-1830': ['Marseille, France', 'Analysis-ready imagery'], 'AR-1847': ['Camargue, France', 'Habitat reference mosaic'], 'AR-1845': ['Extremadura, Spain', 'Water surface map'],
    'AR-1834': ['Naples, Italy', 'Optical change map'], 'AR-1732': ['Po Valley, Italy', 'Crop condition map'], 'AR-1739': ['Eastern Mediterranean', 'Optical imagery']
  };
  D.requests.forEach((r) => { const f = FAB[r.id]; if (f) { r.area = f[0]; r.product = f[1]; } });

  // The urgent request: hidden until the presenter introduces it.
  D.urgent = {
    id: 'AR-1842', cust: 'CUST-GR-CIVPROT', title: 'Wildfire observation — Attica, Greece', area: 'Attica, Greece (AOI-ATTICA-01)',
    product: 'Optical fire-impact map', prio: 'Emergency', sensor: 'Optical', deadline: T('18:00'), submitted: T('14:00:30'),
    phase: 'intake', sat: null, acq: null, station: null, proc: null, protectedWork: false,
    contract: 'CONTRACT-GR-EMERGENCY', sla: 'SLA-GR-EMERGENCY', licence: 'LIC-GR-CIVPROT', compliance: 'CMP-1842',
    resolution: '≤ 0.5 m', cloudMax: '≤ 20 %', coverageMin: '≥ 95 %', baseline: 'BASE-ATTICA-0710',
    aoi: { id: 'AOI-ATTICA-01', lat: 38.08, lon: 23.75, radiusKm: 25, bbox: [23.55, 37.95, 23.95, 38.23] },
    context: { wind: '28 kph from 315°', humidity: '24 %', temp: '36 °C', smoke: '8 %' },
    firePerimeter: [[23.68, 38.06], [23.72, 38.10], [23.79, 38.12], [23.83, 38.08], [23.78, 38.03], [23.71, 38.02], [23.68, 38.06]]
  };

  D.stageLabels = {
    intake: ['Not submitted', 'Pending validation', 'Information requested', 'Approved', 'Rejected'],
    acquisitionPlanning: ['Not eligible', 'To plan', 'In progress', 'Awaiting approval', 'Scheduled'],
    downlinkPlanning: ['Not eligible', 'To schedule', 'Scheduled'],
    operationalApproval: ['Not eligible', 'Checks pending', 'Awaiting command approval', 'Awaiting release', 'Released'],
    acquisitionExecution: ['Not started', 'Awaiting command upload', 'Acquiring', 'Completed'],
    dataReception: ['Not scheduled', 'Expected', 'Received'],
    processingQc: ['Not eligible', 'Ready to process', 'Queued', 'Processing', 'Quality review', 'Quality hold', 'Approved'],
    delivery: ['Not eligible', 'Ready to publish', 'Published', 'Delivered']
  };
  D.stageTitles = { intake: 'Intake', acquisitionPlanning: 'Acquisition planning', downlinkPlanning: 'Downlink planning', operationalApproval: 'Operational approval', acquisitionExecution: 'Acquisition', dataReception: 'Data reception', processingQc: 'Processing & QC', delivery: 'Delivery' };

  D.fleet = [
    { id: 'OPT-01', plane: 1, status: 'Nominal', note: 'Committed · AR-1739 14:29 (protected)' },
    { id: 'OPT-02', plane: 1, status: 'Nominal', note: 'Available' },
    { id: 'OPT-03', plane: 1, status: 'Nominal', note: 'Available · forecast cloud 78 % over Attica' },
    { id: 'OPT-04', plane: 2, status: 'Nominal', note: 'Available' },
    { id: 'OPT-05', plane: 2, status: 'Nominal', note: 'Committed · AR-1732 15:23' },
    { id: 'OPT-10', plane: 4, status: 'Nominal', note: 'Committed · AR-1840 15:28' },
    { id: 'OPT-11', plane: 4, status: 'Nominal', note: 'Committed · AR-1841 15:43' },
    { id: 'OPT-14', plane: 5, status: 'Nominal', note: 'Available · no commitments' },
    { id: 'OPT-15', plane: 5, status: 'Maintenance', note: 'Planned maintenance' },
    { id: 'SAR-01', plane: 1, status: 'Nominal', note: 'Radar — not a contractual optical substitute' },
    { id: 'SAR-03', plane: 1, status: 'Nominal', note: 'Committed · AR-1837 14:38 (protected)' },
    { id: 'SAR-05', plane: 2, status: 'Degraded', note: 'Reduced capacity' }
  ];

  D.stations = [
    { id: 'gs-norway', name: 'Svalbard (Norway)', lat: 78.23, lon: 15.4, antennas: ['ANT-01', 'ANT-02'], elevMask: 10 },
    { id: 'gs-spain', name: 'Southern Europe Station (Spain)', lat: 27.76, lon: -15.63, antennas: ['ANT-01'], elevMask: 10 },
    { id: 'gs-kenya', name: 'Equatorial Station (Kenya)', lat: -2.99, lon: 40.19, antennas: ['ANT-01'], elevMask: 10 },
    { id: 'hq-rome', name: 'Operations Center (Rome)', lat: 41.9, lon: 12.5, antennas: [], hq: true }
  ];

  // Reservations (antenna passes). Edited by gate effects through selectors reservations[id].field
  const P = (id, station, ant, sat, start, end, req, state) => ({ id, station, ant, sat, start: T(start), end: T(end), req, state: state || 'Reserved', rate: '400 Mbps' });
  D.reservations = [
    P('GP-1739', 'gs-norway', 'ANT-02', 'OPT-01', '14:35:40', '14:38:40', 'AR-1739'),
    P('GP-1837', 'gs-kenya', 'ANT-01', 'SAR-03', '14:44:00', '14:48:00', 'AR-1837'),
    P('GP-AGR-1', 'gs-spain', 'ANT-01', 'OPT-05', '15:49:00', '15:58:00', 'AR-1732'),
    P('GP-AGR-2', 'gs-spain', 'ANT-01', 'OPT-05', '15:24:00', '15:34:00', 'AR-1732', 'Standby'),
    P('GP-1840', 'gs-norway', 'ANT-01', 'OPT-10', '15:34:00', '15:37:00', 'AR-1840'),
    P('GP-1841', 'gs-kenya', 'ANT-01', 'OPT-11', '15:49:00', '15:52:00', 'AR-1841'),
    P('GP-BG-3', 'gs-norway', 'ANT-01', 'SAR-04', '15:24:00', '15:34:00', 'AR-1838')
  ];

  D.queue = [
    { id: 'AR-1811', start: T('14:41'), end: T('14:54'), note: 'Urban change · Lyon' },
    { id: 'AR-1815', start: T('14:46'), end: T('14:59'), note: 'Coastal monitoring · Sicily' },
    { id: 'AR-1821', start: T('14:51'), end: T('15:04'), note: 'Irrigation · Andalusia (AgriCo, standard)' }
  ];
  D.processing = { pipeline: 'PDGS-OPT-01', handoffMin: 5, steps: [['Ingest & checksum', 1], ['Radiometric calibration', 2], ['Orthorectification', 3], ['Cloud & smoke masking', 2], ['Change assessment', 3], ['Packaging', 2]], deliveryMin: 5 };

  D.opportunities = [
    { id: 'OPP-7709', sat: 'SAR-01', time: T('14:28'), cloud: '0 %', offNadir: 18, verdict: 'Rejected', reason: 'Radar sensor — not a contractual optical product' },
    { id: 'OPP-7710', sat: 'OPT-01', time: T('14:29'), cloud: '9 %', offNadir: 20, verdict: 'Escalation', reason: 'Protected conflict with AR-1739 (Defence)' },
    { id: 'OPP-7711', sat: 'OPT-03', time: T('14:32'), cloud: '78 %', offNadir: 12, verdict: 'Rejected', reason: 'Forecast cloud 78 % exceeds 20 % limit' },
    { id: 'OPP-7712', sat: 'OPT-02', time: T('14:30'), cloud: '12 %', offNadir: 0, verdict: 'Eligible', reason: 'Coverage 98 %, 0.5 m, battery/storage within limits, no conflict' },
    { id: 'OPP-7713', sat: 'OPT-14', time: T('15:20'), cloud: '9 %', offNadir: 6, verdict: 'Standby', reason: 'Same-day contingency · weather window refreshed by nowcast' },
    { id: 'OPP-7714', sat: 'OPT-04', time: T('12:50', 1), cloud: '8 %', offNadir: 0, verdict: 'Fallback', reason: 'Next-day retry — misses the 18:00 UTC deadline' }
  ];

  D.constraints = [
    'Emergency priority does not pre-empt protected or reserved work without human arbitration.',
    'Optical acquisition requires forecast cloud ≤ 20 %, coverage ≥ 95 %, resolution ≤ 10 m, battery ≥ 25 % after cost.',
    'Antenna reservations are exclusive per antenna; Spain has a single antenna.',
    'MissionControl alone approves and releases commands; approvals reference the exact plan version.',
    'Dual-use export screening is confirmed by a person before acceptance.',
    'Delivery estimate = downlink end + 5 min handoff + 13 min processing + 5 min delivery.'
  ];

  D.mission = { plan: 'MP-20260714-042', commandPlan: 'CP-20260714-021', alert: 'ALERT-GR-0714' };
})();
