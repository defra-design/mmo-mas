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
  id: string; consultee: string; type: string; status: string; received: string; review: string;
};
export type CommentReviewRow = {
  id: string; name: string; received: string; theme: string; review: string;
};
export type ThemeRow = { id: string; name: string; comments: string; review: string };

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

/** Each comment that isn't under a theme, with its own position. */
export function unthemedCommentRows(caseId: string, c: CaseTasks, consultation: Consultation) {
  return commentsFor(caseId, consultation)
    .filter(comment => !themesOf(c, comment.id).length)
    .map(comment => ({
      id: comment.id,
      name: comment.name,
      position: c.consultationReview.comments[comment.id]?.position ?? '',
    }));
}

/**
 * Every position recorded on Review consultation responses as one block of
 * text, for the read-only Your positions field on Summarise consultation. In
 * D365 a Power Automate flow writes it when the review task is completed.
 */
export function compiledPositions(caseId: string, c: CaseTasks, consultation: Consultation) {
  const { themes, comments } = c.consultationReview;
  const arrived = commentsFor(caseId, consultation);
  const consultees = consulteePositionRows(caseId, c, consultation)
    .map(row => `${row.consultee}${row.action ? ` (${row.action})` : ''}\n${row.position || 'No position recorded'}`);
  const themed = themes.map(theme => {
    const under = arrived.filter(comment => comments[comment.id]?.themeIds.includes(theme.id));
    const count = under.length;
    // Positions on anything a comment raises that its themes do not cover,
    // shown once, under the comment's first theme.
    const extras = under
      .filter(comment => themesOf(c, comment.id)[0]?.id === theme.id && comments[comment.id]?.extra?.trim())
      .map(comment => `\n\n${comment.name} (not covered by ${themesOf(c, comment.id).length > 1 ? 'its themes' : 'the theme'})\n${comments[comment.id]!.extra}`);
    return `${theme.name} (${count} comment${count === 1 ? '' : 's'})\n${theme.position || 'No position recorded'}${extras.join('')}`;
  });
  const own = unthemedCommentRows(caseId, c, consultation)
    .map(row => `${row.name}\n${row.position || 'No position recorded'}`);
  return [
    'Consultees', ...consultees,
    'Public comment themes', ...(themed.length ? themed : ['None']),
    'Public comments with no theme', ...(own.length ? own : ['None']),
  ].join('\n\n');
}

/** The themes a comment is under, in the order they were chosen. */
export function themesOf(c: CaseTasks, commentId: string) {
  const ids = c.consultationReview.comments[commentId]?.themeIds ?? [];
  return ids.flatMap(id => c.consultationReview.themes.filter(t => t.id === id));
}

/** A comment is reviewed once every one of its themes has a position or, with no theme, it has its own. */
export function commentReviewed(c: CaseTasks, commentId: string) {
  const themes = themesOf(c, commentId);
  return themes.length
    ? themes.every(theme => filled(theme.position))
    : filled(c.consultationReview.comments[commentId]?.position);
}

export function commentReviewRows(caseId: string, c: CaseTasks, consultation: Consultation): CommentReviewRow[] {
  return commentsFor(caseId, consultation).map(comment => {
    const themes = themesOf(c, comment.id);
    return {
      id: comment.id,
      name: comment.name,
      received: comment.received,
      // A formula column in D365: the themes' names, "No theme" once the comment
      // has a position of its own, and empty (---) until then.
      theme: themes.length ? themes.map(theme => theme.name).join(', ')
        : c.consultationReview.comments[comment.id]?.position?.trim() ? 'No theme' : '',
      review: commentReviewed(c, comment.id) ? REVIEWED : NOT_REVIEWED,
    };
  });
}

export function themeRows(caseId: string, c: CaseTasks, consultation: Consultation): ThemeRow[] {
  const arrived = commentsFor(caseId, consultation).map(comment => comment.id);
  return c.consultationReview.themes.map(theme => ({
    id: theme.id,
    name: theme.name,
    comments: String(arrived.filter(id => c.consultationReview.comments[id]?.themeIds.includes(theme.id)).length),
    review: filled(theme.position) ? REVIEWED : NOT_REVIEWED,
  }));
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
