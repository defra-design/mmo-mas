// src/utils/consultationReview.ts
// The Review consultation responses and Summarise consultation tasks' rows and
// statuses, worked out from the case's consultation, the responses that have
// arrived and the caseworker's saved positions. In D365 the review statuses
// would be calculated columns, and the task status set by a flow.
import type { CaseTasks, TaskStatus } from '../context/TaskContext';
import { consultationFor } from './consultationCase';
import type { Consultation } from './consultationCase';
import { commentsFor, responseFor } from './consultationResponses';

export const REVIEWED = 'Recorded';
export const NOT_REVIEWED = 'Not recorded';

export type ConsulteeReviewRow = {
  id: string; consultee: string; type: string; status: string; received: string; action: string; review: string;
};
export type CommentReviewRow = {
  id: string; name: string; received: string; action: string; review: string;
};

const filled = (text: string | undefined) => Boolean(text?.trim());

export function consulteeReviewRows(caseId: string, c: CaseTasks, consultation: Consultation): ConsulteeReviewRow[] {
  return (c.consultees[caseId] ?? []).map(row => {
    const response = responseFor(caseId, row.id, consultation);
    const responded = response.status === 'Responded';
    return {
      id: row.id,
      consultee: row.organisation,
      type: row.consultationType,
      status: response.status,
      received: response.received ?? '',
      // The answer to "Will this response need a condition or an advisory?",
      // word for word: a lookup of the choice column in D365, --- until answered.
      action: responded ? c.consultationReview.responseActions[row.id] ?? '' : '',
      review: responded
        ? (filled(c.consultationReview.responses[row.id]) && filled(c.consultationReview.responseActions[row.id]) ? REVIEWED : NOT_REVIEWED)
        : '',
    };
  });
}

/** Each consultee who responded, with the position recorded on it. */
export function consulteePositionRows(caseId: string, c: CaseTasks, consultation: Consultation) {
  return (c.consultees[caseId] ?? [])
    .filter(row => responseFor(caseId, row.id, consultation).status === 'Responded')
    .map(row => ({
      id: row.id,
      consultee: row.organisation,
      position: c.consultationReview.responses[row.id] ?? '',
      action: c.consultationReview.responseActions[row.id] ?? '',
    }));
}

/** Each public comment received, with the position recorded on it. */
export function commentPositionRows(caseId: string, c: CaseTasks, consultation: Consultation) {
  return commentsFor(caseId, consultation).map(comment => ({
    id: comment.id,
    name: comment.name,
    position: c.consultationReview.comments[comment.id]?.position ?? '',
    action: c.consultationReview.comments[comment.id]?.action ?? '',
  }));
}

/**
 * Every position recorded on Review consultation responses as one block of
 * text, for the read-only Your positions field on Summarise consultation. In
 * D365 a Power Automate flow writes it when the review task is completed.
 */
export function compiledPositions(caseId: string, c: CaseTasks, consultation: Consultation) {
  const consultees = consulteePositionRows(caseId, c, consultation)
    .map(row => `${row.consultee}${row.action ? ` (${row.action})` : ''}\n${row.position || 'No position recorded'}`);
  const comments = commentPositionRows(caseId, c, consultation)
    .map(row => `${row.name}${row.action ? ` (${row.action})` : ''}\n${row.position || 'No position recorded'}`);
  return [
    'Consultees', ...consultees,
    'Public comments', ...(comments.length ? comments : ['None']),
  ].join('\n\n');
}

export function commentReviewRows(caseId: string, c: CaseTasks, consultation: Consultation): CommentReviewRow[] {
  return commentsFor(caseId, consultation).map(comment => ({
    id: comment.id,
    name: comment.name,
    received: comment.received,
    // The answer to "Will this comment need a condition or an advisory?", as on
    // the Consultee responses grid. Recorded once both questions are answered.
    action: c.consultationReview.comments[comment.id]?.action ?? '',
    review: filled(c.consultationReview.comments[comment.id]?.position) && filled(c.consultationReview.comments[comment.id]?.action)
      ? REVIEWED : NOT_REVIEWED,
  }));
}

/**
 * The counts in the Overview section of Review consultation responses, worded
 * as on the Consultation responses tab: "4 of 6 responded", with ", 1 did not
 * respond" once the consultee closing date has passed. In D365 these are text
 * columns on the case, kept up to date as each response arrives.
 */
export function consultationCounts(caseId: string, c: CaseTasks, consultation: Consultation) {
  const consultees = (c.consultees[caseId] ?? []).map(row => ({
    type: row.consultationType,
    status: responseFor(caseId, row.id, consultation).status,
  }));
  const count = (type: string, withMissed: boolean) => {
    const list = consultees.filter(row => row.type === type);
    const responded = list.filter(row => row.status === 'Responded').length;
    const missed = withMissed ? list.filter(row => row.status === 'Did not respond').length : 0;
    return `${responded} of ${list.length} responded${missed ? `, ${missed} did not respond` : ''}`;
  };
  return {
    advice: count('Request for advice', true),
    // A notified consultee isn't asked for advice, so the tab doesn't count
    // the ones who didn't respond.
    notifications: count('Application notification', false),
    comments: `${commentsFor(caseId, consultation).length} received`,
  };
}

/** How many of the responses and comments received so far are reviewed, out of how many. */
export function reviewProgress(caseId: string, c: CaseTasks, consultation: Consultation) {
  const reviews = [
    ...consulteeReviewRows(caseId, c, consultation).map(row => row.review).filter(Boolean),
    ...commentReviewRows(caseId, c, consultation).map(row => row.review),
  ];
  return { reviewed: reviews.filter(review => review === REVIEWED).length, total: reviews.length };
}

/**
 * Cannot start yet until consultation starts. Done once the caseworker ticks
 * "Select to mark the task as complete" and saves; the form only lets them once
 * consultation has closed and everything received is reviewed.
 */
export function reviewConsultationStatus(caseId: string, c: CaseTasks): TaskStatus {
  const consultation = consultationFor(caseId, c);
  if (!consultation) return 'Cannot start yet';
  if (c.consultationReview.completed) return 'Done';
  return reviewProgress(caseId, c, consultation).reviewed > 0 ? 'In progress' : 'To do';
}

export function summariseConsultationStatus(caseId: string, c: CaseTasks): TaskStatus {
  if (c.consultationSummaryForm.completed) return 'Done';
  if (reviewConsultationStatus(caseId, c) !== 'Done') return 'Cannot start yet';
  return c.consultationSummaryForm.summary.trim() ? 'In progress' : 'To do';
}
