/* Meridian standalone demo — scenario metadata, applications and clock.
   Edit this file independently of the UI. All times are UTC. */
(function () {
  const D = (window.MD_DATA = window.MD_DATA || {});
  D.meta = {
    scenarioId: 'attica-20260714-afternoon',
    requestId: 'AR-1842',
    company: 'Meridian',
    hq: 'Rome',
    start: '2026-07-14T14:00:00Z',
    deadline: '2026-07-14T18:00:00Z',
    slaHours: 4,
    fleet: { satellites: 30, sar: 15, optical: 15, planes: 5, perPlane: 6, nominal: 27, degraded: 2, maintenance: 1 },
    network: { stations: 3, antennas: 4 },
    manualBaseline: {
      deliveredAt: '2026-07-15T14:00:00Z',
      note: 'Manual operations: first attempt 14:30 UTC fails on measured cloud; the next eligible optical opportunity is 15 Jul 12:50 UTC (OPP-7714).'
    }
  };

  D.apps = [
    { id: 'portal', app: 'Customer Tasking', name: 'Customer Tasking Portal', code: 'CT', role: 'Greek Civil Protection', desc: 'Request an observation, follow its progress and retrieve authorized products.' },
    { id: 'tasking', app: 'Tasking Desk', name: 'Request Intake & Priority Management', code: 'TD', role: 'Tasking Operator', desc: 'Qualify customer requests and arbitrate competing priorities against contracts and SLAs.' },
    { id: 'planner', app: 'OrbitPlanner', name: 'Mission Planning System', code: 'MP', role: 'Mission Planner', desc: 'Find observation opportunities and reserve constellation capacity for an acquisition plan.' },
    { id: 'ground', app: 'GroundLink', name: 'Ground Station & Downlink Management', code: 'GN', role: 'Ground Network Operator', desc: 'Plan transmission routes, allocate reserved antenna capacity and track data reception.' },
    { id: 'production', app: 'GeoFactory', name: 'Imagery Processing & Quality Control', code: 'GF', role: 'Geospatial Operator / Delivery Manager', desc: 'Generate analysis-ready products, assess image quality and deliver authorized results.' },
    { id: 'control', app: 'MissionControl', name: 'Satellite Operations / Mission Control', code: 'MC', role: 'Authorized Mission Control Supervisor', desc: 'Validate, authorize and supervise safety-relevant satellite operations.' },
    { id: 'occ', app: 'Operations overview', name: 'Cross-application Operations Overview', code: 'OC', role: 'Operations Supervisor', desc: 'Inspect request chronology, handoffs and audit across applications.' }
  ];

  D.agents = {
    intake: { name: 'Tasking Intake Agent', short: 'Intake', level: 'L4', app: 'tasking', role: 'Qualifies incoming requests: completeness, entitlement, export screening, rights and SLA.' },
    priority: { name: 'Priority Negotiation Agent', short: 'Priority', level: 'L3', app: 'tasking', role: 'Arbitrates competing requests under SLA and capacity policy; protects committed work; routes exceptions to a person.' },
    planning: { name: 'Acquisition Planning Agent', short: 'Planning', level: 'L3', app: 'planner', role: 'Screens opportunities against orbit, weather, commitments, ground and processing; prepares plans without mutating them.' },
    downlink: { name: 'Downlink & Processing Agent', short: 'Downlink', level: 'L4', app: 'ground', role: 'Allocates reserved antenna capacity, reconciles reception and coordinates the processing queue.' },
    delivery: { name: 'Product Delivery Agent', short: 'Delivery', level: 'L4', app: 'production', role: 'Runs the quality gate, checks recipient, licence and export rights, prepares publication and delivery.' }
  };

  D.people = {
    taskingOperator: { name: 'E. Rossi', role: 'Tasking Operator' },
    planner: { name: 'M. Conti', role: 'Mission Planner' },
    supervisor: { name: 'L. Bianchi', role: 'Planning Supervisor' },
    mcSupervisor: { name: 'A. Greco', role: 'Mission Control Supervisor' },
    groundOperator: { name: 'S. Marino', role: 'Ground Network Operator' },
    pdgs: { name: 'T. Ferri', role: 'Geospatial Operator' },
    delivery: { name: 'C. Romano', role: 'Delivery Manager' }
  };
})();
