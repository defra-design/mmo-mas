// src/utils/cases.ts
// The cases in Iteration 3 and which applicant's application each one holds.
// Every case shares one design; what differs is its application (the CDP pages
// and marine plan policies) and the stage it starts at (see context/caseSeeds).

export type Application = 'teignmouth' | 'hayling' | 'brixham' | 'exmouth' | 'dart' | 'bude';

/** Not yet allocated to a caseworker; nobody has worked on it. */
export const UNALLOCATED_CASE_ID = 'MLA/2026/10001';
/** Early in assessment: Site check is done and every other task is ready. */
export const FRESH_CASE_ID = 'MLA/2026/10015';
/** Further into assessment: the applicant's public notice photos have arrived. */
export const EVIDENCE_CASE_ID = 'MLA/2026/10014';
/** Replacement public notice photos have arrived after some were not accepted. */
export const RESUBMISSION_CASE_ID = 'MLA/2026/10013';
/** In consultation (see consultationCase.ts). */
export const CONSULTATION_CASE_ID = 'MLA/2026/10006';
/** Consultation has closed: it started 20 days ago with the 14-day consultee
 *  period, so it closed 6 days ago, and the responses and comments are in. */
export const CLOSED_CONSULTATION_CASE_ID = 'MLA/2026/10016';

const applications: Record<string, Application> = {
  [UNALLOCATED_CASE_ID]: 'dart',
  [FRESH_CASE_ID]: 'teignmouth',
  [EVIDENCE_CASE_ID]: 'exmouth',
  [RESUBMISSION_CASE_ID]: 'brixham',
  [CONSULTATION_CASE_ID]: 'hayling',
  [CLOSED_CONSULTATION_CASE_ID]: 'bude',
};

export function applicationFor(caseId: string): Application {
  return applications[caseId] ?? 'teignmouth';
}

