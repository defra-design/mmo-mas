// src/utils/budeCaseAnswers.ts
// MLA/2026/10016, Bude outfall pipe repair. Its consultation has closed: it
// started 20 days ago with the 14-day consultee period, so it closed 6 days ago.
// The applicant's answers match public/cdp/*-bude.html and
// marine-plan-policies-bude.json (the application is from the GOV.UK
// prototype's consultation v3 list, written out in full here). The caseworker's
// answers are for every task done before consultation, made up to fit the
// application and the responses in public/cdp/consultation-responses-bude.json.
// They seed the case's saved answers (see context/caseSeeds.ts).
import type {
  ConsulteeRow,
  MppAnswer,
  PublicRegisterForm,
  SiteCheckForm,
  SiteNoticeForm,
  WfdForm,
} from '../context/TaskContext';
import { SITE_NOTICE } from './publicNoticeRequirement';

// The applicant's proposed works summary (public/cdp/project-details-bude.html).
export const BUDE_PROPOSED_WORKS =
  'We are applying for a marine licence to repair the end of the surface water outfall pipe on ' +
  'Summerleaze Beach in Bude. Storms last winter broke up the concrete surround on the last 20 ' +
  'metres of the pipe, and 4 of the pipe joints are now leaking. We will break out the damaged ' +
  'concrete, replace the 4 joints and cast a new concrete surround in the same place and to the ' +
  'same size. The work will be done with a small excavator from the beach at low tide and will ' +
  'take about 3 weeks.';

// The applicant's WFD assessment (public/cdp/water-framework-directive-bude.html),
// a dead link as on the GOV.UK prototype.
export const BUDE_WFD_DOCUMENT = { fileName: 'bude-outfall-wfd-assessment.pdf', href: '#' };

// Matches the Withholding information tab (public/cdp/public-register-bude.html).
export const BUDE_WITHHOLD_REQUEST =
  'The contract price and our contractor’s day rates for plant and labour, shown in the ' +
  'schedule of works (construction drawing 2). These were agreed in a competitive tender and ' +
  'our contractor has asked us to keep them confidential, as they bid for other coastal works ' +
  'in Cornwall.';

export const BUDE_SITE_CHECK: SiteCheckForm = {
  coordinatesOk: 'Yes',
  withinMile: 'Yes',
  notes: 'The site is at the seaward end of the outfall on Summerleaze Beach, Bude, and matches the uploaded site file. It is in the intertidal area, so a WFD assessment is needed for the Cornwall North coastal water body. The site is inside the Hartland Point to Tintagel Marine Conservation Zone and next to the Bude Summerleaze designated bathing water.',
};

export const BUDE_WFD: WfdForm = {
  review: 'Yes',
  initialConsiderations: 'The applicant’s WFD assessment covers the Cornwall North coastal water body and concludes no deterioration, as the repair keeps to the existing footprint. It does not say how surface water flows in the pipe will be managed while the joints are replaced, or how wet concrete and washout water will be kept out of the sea. Ask the Environment Agency to comment on both as part of consultation.',
};

// One assessment per Bude policy (the 30 South West marine plan policies the
// applicant answered).
export const BUDE_MPP: Record<string, MppAnswer> = {
  'SW-CC-1': { outcome: 'Compliant', reason: 'No saltmarsh, seagrass or other flood defence or carbon storage habitat at the site, which is open sand.' },
  'SW-CC-3': { outcome: 'Compliant', reason: 'The outfall stays the same length, width and height, so there is no change to how sand moves along the beach.' },
  'SW-CO-1': { outcome: 'Compliant', reason: 'Only a working area of about 40 by 10 metres is fenced off, at low tide. The beach, Sea Pool and slipway stay open, and the dates are agreed with the harbour.' },
  'SW-CE-1': { outcome: 'Compliant', reason: 'No other works are planned on Summerleaze Beach in March or April 2027. The Sea Pool clean is in May, after the works finish.' },
  'SW-AQ-2': { outcome: 'Compliant', reason: 'Not relevant. The works do not provide or affect aquaculture infrastructure.' },
  'SW-CAB-1': { outcome: 'Compliant', reason: 'Not relevant. No cables are being installed.' },
  'SW-DD-2': { outcome: 'Compliant', reason: 'Not relevant. No dredging or disposal at sea. Broken concrete is taken off the beach for recycling.' },
  'SW-INF-1': { outcome: 'Compliant', reason: 'The outfall drains about 300 homes and the town centre. Repairing it reduces the risk of surface water flooding behind the beach.' },
  'SW-PS-1': { outcome: 'Consultation required', reason: 'The site is inside the Bude Harbour area and plant will use the Summerleaze slipway. Ask Bude Harbour Authority to confirm the works will not affect safe use of the harbour and slipway.' },
  'SW-REN-1': { outcome: 'Compliant', reason: 'Not relevant. The works do not involve renewable energy.' },
  'SW-AIR-1': { outcome: 'Compliant', reason: 'One small excavator and a dumper, at low tide for about 3 weeks, with engines off when not in use. No lasting effect on air quality.' },
  'SW-BIO-1': { outcome: 'Compliant', reason: 'The intertidal survey found no priority habitats within 50 metres of the works. The reef at Barrel Rock, about 150 metres away, is avoided.' },
  'SW-BIO-2': { outcome: 'Compliant', reason: 'Like for like repair on open sand, so no change to how species move along the shore.' },
  'SW-BIO-3': { outcome: 'Compliant', reason: 'No loss of coastal habitat. The works are on mobile sand and plant keeps off the rocks.' },
  'SW-DIST-1': { outcome: 'Consultation required', reason: 'Short, low tide works only, but turnstones and oystercatchers feed on the tideline. Ask Natural England whether any timing or other measures are needed to avoid disturbance.' },
  'SW-INNS-1': { outcome: 'Compliant', reason: 'Plant is washed and checked before it arrives and is not used in another water body during the works.' },
  'SW-ML-2': { outcome: 'Compliant', reason: 'Broken concrete, old joints and shuttering are taken off the beach on the same tide and recycled. Nothing left between tides.' },
  'SW-MPA-1': { outcome: 'Consultation required', reason: 'The site is inside the Hartland Point to Tintagel MCZ. The applicant says the works avoid its rock features. Natural England need to agree the works will not hinder the conservation objectives.' },
  'SW-UWN-1': { outcome: 'Compliant', reason: 'Not relevant. No impulsive sound. The breaker is only used in the dry.' },
  'SW-UWN-2': { outcome: 'Compliant', reason: 'All work is in the dry at low tide, so no underwater noise.' },
  'SW-WQ-1': { outcome: 'Consultation required', reason: 'Wet concrete is poured on the beach next to a designated bathing water, and the applicant does not say how flows in the pipe will be managed. Ask the Environment Agency whether the pollution controls are enough.' },
  'SW-ACC-1': { outcome: 'Compliant', reason: 'The beach stays open, with a marshal on the slipway when plant is moving. The coast path is not affected.' },
  'SW-EMP-1': { outcome: 'Compliant', reason: 'A local contractor does the work. No net increase in jobs, but it supports existing ones.' },
  'SW-FISH-1': { outcome: 'Compliant', reason: 'Not relevant. The works do not involve the fishing industry.' },
  'SW-FISH-2': { outcome: 'Consultation required', reason: 'The applicant says the 2 crab and lobster boats can still launch. Ask Cornwall IFCA to confirm, and whether there is any other fishing or bait digging at the outfall.' },
  'SW-FISH-3': { outcome: 'Compliant', reason: 'No known spawning or nursery grounds at the outfall. The works are on the beach, not in the River Neet.' },
  'SW-HER-1': { outcome: 'Consultation required', reason: 'The listed Bude Canal sea lock and breakwater are close to the works. Ask Historic England whether the compound and plant route protect their setting, and to comment on the finds protocol.' },
  'SW-SOC-1': { outcome: 'Compliant', reason: 'Notices at the top of the slipway and on the Sea Pool noticeboard will explain the works.' },
  'SW-SCP-1': { outcome: 'Compliant', reason: 'The new surround looks the same as the old one, and the broken concrete and exposed steel are removed.' },
  'SW-TR-1': { outcome: 'Compliant', reason: 'Working in March, before the Easter holidays, avoids the visitor season and makes the beach safer.' },
};

const consultee = (id: string, organisation: string, notes = ''): ConsulteeRow => ({
  id,
  organisation,
  consultationType: notes ? 'Request for advice' : 'Application notification',
  notes,
});

// The 8 consultees on the Consultation responses tab. The ids match
// public/cdp/consultation-responses-bude.json.
export const BUDE_CONSULTEES: ConsulteeRow[] = [
  consultee('bude-ne', 'Natural England (NE)', 'We would like your advice on whether the works are capable of affecting the Hartland Point to Tintagel Marine Conservation Zone, and on any measures you would recommend to avoid disturbing birds feeding on the tideline.'),
  consultee('bude-ea', 'Environment Agency (EA)', 'We would like your advice on whether the works comply with the Water Framework Directive, based on the applicant’s WFD assessment, and on the risk to the Bude Summerleaze bathing water from pouring concrete on the beach.'),
  consultee('bude-mca', 'Maritime and Coastguard Agency (MCA)', 'We would like your advice on whether the works or the repaired outfall are a risk to navigation, and any measures you would recommend.'),
  consultee('bude-ifca', 'Cornwall Inshore Fisheries and Conservation Authority (IFCA)', 'We would like your advice on any effect on fishing, potting boats launching from Bude, or bait digging near the outfall.'),
  consultee('bude-he', 'Historic England (HE)', 'We would like your advice on the effect of the works on the listed Bude Canal sea lock and breakwater, and on the applicant’s protocol for finds.'),
  consultee('bude-harbour', 'Bude Harbour Authority', 'We would like your advice on whether the works and the use of the Summerleaze slipway will affect the safe use of the harbour.'),
  consultee('bude-cornwall', 'Cornwall Council'),
  consultee('bude-town', 'Bude-Stratton Town Council'),
];

export const BUDE_CONSULTATION_PERIOD = '14 days';

// The applicant asked for the contract price and day rates to be withheld. The
// caseworker agreed in full before consultation.
export const BUDE_PUBLIC_REGISTER: PublicRegisterForm = {
  commercialAgree: 'Agree - withhold all of it',
  commercialApplicantText: '',
  commercialRationale: 'The contract price and day rates came from a competitive tender and would harm the contractor’s position on other bids if published. They are not needed to understand the works or their effects, so withholding them does not affect anyone’s ability to comment.',
  personalInfo: 'No',
  personalInfoDetail: '',
  completed: true,
};

export const BUDE_SITE_NOTICE: SiteNoticeForm = {
  needsNotice: SITE_NOTICE,
  rationale: '',
  summary: 'Repair of the last 20 metres of the surface water outfall pipe on Summerleaze Beach, Bude: breaking out the damaged concrete surround, replacing 4 pipe joints and casting a new surround. Works in March and April 2027, from the beach at low tide, for about 3 weeks.',
  groups: 'Both',
};
