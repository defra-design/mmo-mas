// src/utils/recordDecision.ts
// The applicant's response to the consultation summary, and the Record decision
// task's status. The response arrives from CDP: the applicant has a deadline
// (assumed to be 7 days from sending, still to be confirmed by the BA) to
// comment or say they have no comments. In D365 a flow would set the task
// status once the response arrives or the deadline passes.
import type { CaseTasks, TaskStatus } from '../context/TaskContext';
import { addDays, isoDate } from './consultationCase';
import { applicationFor } from './cases';
import type { Application } from './cases';

export const RESPONSE_DAYS = 7;

export const DECISION_OPTIONS = ['Grant', 'Refuse'];

export type ApplicantResponse =
  | { status: 'Awaiting response'; deadline: string }
  | { status: 'Did not respond'; deadline: string }
  | { status: 'Responded'; deadline: string; received: string; comment: string };

// What each applicant sends back, as it arrives from CDP. The prototype has it
// arrive the day the summary is sent, so the task can be tried straight away;
// the design explorations show the waiting and no-response states.
const responses: Partial<Record<Application, string>> = {
  bude: 'Thank you for the summary.\n\nWe will send the Environment Agency a pollution prevention plan by 14 December 2026. It will cover surface water, concrete and cement washout, refuelling, and where plant will be kept overnight, which is on the hardstanding above the beach.\n\nWe accept the hours of 8am to 6pm on weekdays for the hydraulic breaker and will write to residents on Summerleaze Crescent before work starts.\n\nThe site compound will be in the far corner of Summerleaze car park, away from the level spaces by the slipway. We will keep a fenced route to the Sea Pool open throughout.\n\nThe repair does not change what is discharged after heavy rain. It replaces the broken concrete casing around the existing pipe.',
  hayling: '',
};

export function applicantResponseFor(caseId: string, c: CaseTasks): ApplicantResponse | undefined {
  const { sentOn } = c.consultationSummaryForm;
  if (!sentOn) return undefined;
  const deadline = addDays(sentOn, RESPONSE_DAYS);
  const comment = responses[applicationFor(caseId)];
  if (comment !== undefined) return { status: 'Responded', deadline, received: sentOn, comment };
  return isoDate(new Date()) > deadline
    ? { status: 'Did not respond', deadline }
    : { status: 'Awaiting response', deadline };
}

export function recordDecisionStatus(caseId: string, c: CaseTasks): TaskStatus {
  const form = c.decisionForm;
  if (form.completed) return 'Done';
  const response = applicantResponseFor(caseId, c);
  if (!response || response.status === 'Awaiting response') return 'Cannot start yet';
  return form.decision || form.reasons.trim() ? 'In progress' : 'To do';
}
