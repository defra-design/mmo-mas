// src/utils/closingDateExtensions.ts
// Two closing dates can be extended: the consultees' (Extend consultee closing
// date) and the applicant's, for responding to the consultation summary (Extend
// time to respond to consultation summary). Both tasks use the same form, subgrid and
// Consultation extension record, pointed at their own dates here.
import type { CaseTasks } from '../context/TaskContext';
import { consultationFor } from './consultationCase';
import type { Consultation } from './consultationCase';
import { applicantDeadlineFor } from './recordDecision';

export type ExtensionKind = 'consultee' | 'applicant';

export const EXTENSION_TASK_SLUG: Record<ExtensionKind, string> = {
  consultee: 'extend-closing-date',
  applicant: 'extend-summary-response-time',
};

/** The dates being extended, or undefined while there are none yet. */
export function closingDatesFor(kind: ExtensionKind, caseId: string, c: CaseTasks): Consultation | undefined {
  return kind === 'consultee' ? consultationFor(caseId, c) : applicantDeadlineFor(caseId, c);
}

export function addExtensionFor(kind: ExtensionKind, c: CaseTasks) {
  return kind === 'consultee' ? c.addConsultationExtension : c.addApplicantExtension;
}
