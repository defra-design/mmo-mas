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
  ConsultationReview,
  ConsultationSummaryForm,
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
  'SW-PS-1': { outcome: 'Compliant', reason: 'The site is inside the Bude Harbour area and plant will use the Summerleaze slipway. The harbour master has agreed the working dates and use of the slipway (Other permissions).' },
  'SW-REN-1': { outcome: 'Compliant', reason: 'Not relevant. The works do not involve renewable energy.' },
  'SW-AIR-1': { outcome: 'Compliant', reason: 'One small excavator and a dumper, at low tide for about 3 weeks, with engines off when not in use. No lasting effect on air quality.' },
  'SW-BIO-1': { outcome: 'Compliant', reason: 'The intertidal survey found no priority habitats within 50 metres of the works. The reef at Barrel Rock, about 150 metres away, is avoided.' },
  'SW-BIO-2': { outcome: 'Compliant', reason: 'Like for like repair on open sand, so no change to how species move along the shore.' },
  'SW-BIO-3': { outcome: 'Compliant', reason: 'No loss of coastal habitat. The works are on mobile sand and plant keeps off the rocks.' },
  'SW-DIST-1': { outcome: 'Compliant', reason: 'Turnstones and oystercatchers feed on the tideline, but the works are short, at low tide only and on one small part of the beach, so the birds can feed elsewhere along it.' },
  'SW-INNS-1': { outcome: 'Compliant', reason: 'Plant is washed and checked before it arrives and is not used in another water body during the works.' },
  'SW-ML-2': { outcome: 'Compliant', reason: 'Broken concrete, old joints and shuttering are taken off the beach on the same tide and recycled. Nothing left between tides.' },
  'SW-MPA-1': { outcome: 'Compliant', reason: 'The site is inside the Hartland Point to Tintagel MCZ, but the works are on open sand and keep off its rock features. Like for like repair, so no effect on its conservation objectives.' },
  'SW-UWN-1': { outcome: 'Compliant', reason: 'Not relevant. No impulsive sound. The breaker is only used in the dry.' },
  'SW-UWN-2': { outcome: 'Compliant', reason: 'All work is in the dry at low tide, so no underwater noise.' },
  'SW-WQ-1': { outcome: 'Consultation required', reason: 'Wet concrete is poured on the beach next to a designated bathing water, and the applicant does not say how flows in the pipe will be managed. Ask the Environment Agency whether the pollution controls are enough.' },
  'SW-ACC-1': { outcome: 'Compliant', reason: 'The beach stays open, with a marshal on the slipway when plant is moving. The coast path is not affected.' },
  'SW-EMP-1': { outcome: 'Compliant', reason: 'A local contractor does the work. No net increase in jobs, but it supports existing ones.' },
  'SW-FISH-1': { outcome: 'Compliant', reason: 'Not relevant. The works do not involve the fishing industry.' },
  'SW-FISH-2': { outcome: 'Consultation required', reason: 'The applicant says the 2 crab and lobster boats can still launch. Ask Cornwall IFCA to confirm, and whether there is any other fishing or bait digging at the outfall.' },
  'SW-FISH-3': { outcome: 'Compliant', reason: 'No known spawning or nursery grounds at the outfall. The works are on the beach, not in the River Neet.' },
  'SW-HER-1': { outcome: 'Compliant', reason: 'The listed Bude Canal sea lock and breakwater are about 120 metres away and the compound is on the car park, away from them. The applicant has a protocol for reporting any finds.' },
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

// The 6 consultees on the Consultation responses tab: the 4 that must be
// consulted on every case, Natural England, which was asked for advice and did
// not respond, and Cornwall Council, which was only told about the application
// but responded anyway. The ids match public/cdp/consultation-responses-bude.json.
export const BUDE_CONSULTEES: ConsulteeRow[] = [
  consultee('bude-ea', 'Environment Agency', 'We would like your advice on whether the works comply with the Water Framework Directive, based on the applicant’s WFD assessment, and on the risk to the Bude Summerleaze bathing water from pouring concrete on the beach.'),
  consultee('bude-mmo', 'Hayle Marine Management Organisation Coastal Office', 'We would like your advice on any local knowledge of the site, including fishing, and on how the works could affect other users of the beach.'),
  consultee('bude-mca', 'Maritime and Coastguard Agency', 'We would like your advice on whether the works or the repaired outfall are a risk to navigation, and any measures you would recommend.'),
  consultee('bude-ifca', 'Cornwall Inshore Fisheries and Conservation Authority', 'We would like your advice on any effect on fishing, potting boats launching from Bude, or bait digging near the outfall.'),
  consultee('bude-ne', 'Natural England', 'We would like your advice on any effect on the Hartland Point to Tintagel Marine Conservation Zone, and on the birds that feed and roost on the beach and the breakwater over the winter.'),
  consultee('bude-cornwall', 'Cornwall Council'),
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

// A prototype shortcut (index page): Review consultation responses and
// Summarise consultation filled in and completed, as they appear in the
// summarise-consultation design exploration, so testers can go straight to what
// comes after the summary is sent.
export const BUDE_CONSULTATION_REVIEW: ConsultationReview = {
  responses: {
    'bude-ea': 'We agree with the objection. We will ask the applicant for a pollution prevention plan covering surface water, concrete and cement washout, refuelling and plant on the beach. If it is acceptable we will make it a condition, with the works finished before the bathing season starts on 15 May 2027.',
    'bude-mmo': 'We agree. We will add conditions to keep the slipway clear, with a marshal when plant is moving, and to check that no concrete or steel is left on the beach when the works are finished.',
    'bude-mca': 'We agree with telling the UK Hydrographic Office and issuing a local notice to mariners, and will add these. We do not think a lit marker is needed at this height and have contacted the Maritime and Coastguard Agency to discuss it.',
    'bude-ifca': 'No objection. We will add an advisory to keep the slipway clear when the crab and lobster boats are launching or landing, and to put up a notice for bait diggers.',
    'bude-cornwall': 'No objection. Planning permission for the site compound is for Cornwall Council to decide, not something the marine licence covers. The applicant will need to contact their planning team before work starts.',
  },
  responseActions: { 'bude-ea': 'Condition', 'bude-mmo': 'Condition', 'bude-mca': 'Condition and advisory', 'bude-ifca': 'Advisory', 'bude-cornwall': 'None' },
  comments: {
    'comment-1': { position: 'We agree 7am is too early near homes. We will limit use of the breaker to 8am to 6pm on weekdays and ask the applicant to tell nearby residents before work starts.', action: 'Condition' },
    'comment-2': { position: 'We will ask the applicant to confirm the slipway stays open for people on foot, with a marshal when plant is moving.', action: 'Condition' },
    'comment-3': { position: "Covered by the Environment Agency's advice. We will add a condition to keep plant on the sand and off the rocks, and the pollution prevention plan will cover concrete washout.", action: 'Condition' },
    'comment-4': { position: 'We will limit use of the breaker to 8am to 6pm on weekdays, with no weekend working, and ask the applicant to tell nearby residents before work starts.', action: 'Condition' },
    'comment-5': { position: 'Support noted.', action: 'None' },
    'comment-6': { position: 'We will ask the applicant to confirm where the site compound will go and to keep the level spaces near the slipway free.', action: 'None' },
    'comment-7': { position: 'We agree 7am is too early. We will limit use of the breaker to 8am to 6pm on weekdays.', action: 'Condition' },
    'comment-8': { position: 'We will ask the applicant to avoid using the breaker around high tide while the birds are roosting, and to keep people and plant off the breakwater.', action: 'Advisory' },
    'comment-9': { position: 'Sewage overflows are not part of this application. We will point the commenter to South West Water and the Environment Agency.', action: 'None' },
    'comment-10': { position: 'We will ask the applicant to keep a route along the beach open around the fenced area while work is under way.', action: 'Advisory' },
    'comment-11': { position: 'We will ask the applicant to tell nearby residents which days the breaker will be used, at least a week ahead.', action: 'Advisory' },
    'comment-12': { position: "Covered by the Environment Agency's advice. We will ask the applicant why precast sections are not being used, and the pollution prevention plan will cover wet concrete.", action: 'Condition' },
    'comment-13': { position: 'We will ask the applicant whether the repair changes what is discharged after heavy rain, and whether the Sea Pool needs to close.', action: 'None' },
  },
  completed: true,
};

/** The summary as sent on sentOn (ISO date), with 7 days to respond. */
export function budeConsultationSummary(sentOn: string): ConsultationSummaryForm {
  // Plain text with each heading on a line of its own, matching the summary on
  // the applicant side. No reply-by date: the applicant's page gives it.
  return {
    summary: [
      'Pollution of the bathing water and the sea',
      'The Environment Agency objects to the application until it has seen a pollution prevention plan. We agree a plan is needed. Wet concrete is being poured on a beach next to a designated bathing water, and your application does not say how flows in the pipe will be managed while the joints are open. If we grant a licence, we intend to add a condition requiring you to send us a pollution prevention plan for approval at least 4 weeks before work starts. It will need to cover surface water in the pipe, concrete and cement washout, refuelling, and where plant will be kept. We also intend to require the works to be finished before the bathing water season starts on 15 May 2027.',
      'Working hours and noise',
      'Many people who live and stay near the beach are concerned about the hydraulic breaker, especially early starts. We intend to add a condition limiting use of the breaker to 8am to 6pm on weekdays, with no weekend working, and requiring you to tell nearby residents which days it will be used at least a week ahead.',
      'Using the slipway and the beach',
      'Our Hayle coastal office, Cornwall Inshore Fisheries and Conservation Authority and several members of the public raised the shared use of the slipway and the beach. We intend to add conditions to keep the slipway clear, with a marshal when plant is moving, to keep a route open along the beach and to the Sea Pool while work is under way, and to check that no concrete or steel is left on the beach when the works are finished. We will also add an advisory to keep the slipway clear when the crab and lobster boats are launching or landing, and to put up a notice for bait diggers.',
      'Navigation',
      'The Maritime and Coastguard Agency has no objection. We intend to add conditions requiring you to tell the UK Hydrographic Office about the repaired outfall and to ask Bude Harbour Authority to issue a local notice to mariners. We do not think the lit marker post the agency recommended is needed at this height, and we are discussing this with them.',
      'Wildlife',
      'Natural England did not respond. We have considered the effect on the Hartland Point to Tintagel Marine Conservation Zone and do not think the works will affect it, as they keep off its rock features. We intend to add an advisory to avoid using the breaker around high tide while birds are roosting on the breakwater, and to keep people and plant off the breakwater.',
      'Your response',
      'In your response, please tell us where in Summerleaze car park the site compound will go, as several people asked about the level parking spaces near the slipway. You can also comment on any of the conditions and advisories above. We will take your response into account when we make our decision.',
    ].join('\n\n'),
    responseDays: '7 days',
    completed: true,
    sentOn,
    responseReceived: '',
  };
}
