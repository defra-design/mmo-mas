// src/utils/consultationResponses.ts
// The consultees' responses and the public's comments on a case in
// consultation, as they arrive from CDP. The same JSON feeds the read-only
// Consultation responses tab (public/cdp/consultation-responses.js), standing in
// for the integration that would copy each response into D365 for the
// caseworker to review. Only applications with made-up responses have a file;
// any other case's consultees haven't responded yet and there are no comments.
//
// Each response or comment is dated in days after the consultation started,
// and only shows once that day has come.
import haylingData from '../../public/cdp/consultation-responses-hayling.json';
import budeData from '../../public/cdp/consultation-responses-bude.json';
import type { Application } from './cases';
import { applicationFor } from './cases';
import { addDays, isoDate } from './consultationCase';
import type { Consultation } from './consultationCase';

export interface CdpConsultee {
  id: string;
  name: string;
  type: string;
  asked?: string;
  day?: number;
  by?: string;
  response?: string[];
  document?: string;
  status?: string;
}

export interface CdpComment {
  name: string;
  email: string;
  day: number;
  text: string;
}

interface ResponseData {
  consultees: CdpConsultee[];
  comments: CdpComment[];
}

const data: Partial<Record<Application, ResponseData>> = {
  hayling: haylingData,
  bude: budeData,
};

export function hasResponseData(application: Application) {
  return Boolean(data[application]);
}

export type ResponseStatus = 'Responded' | 'Awaiting response' | 'Did not respond' | 'No response needed';

/** A consultee's response as it stands today. */
export interface ConsulteeResponse {
  status: ResponseStatus;
  /** ISO date it arrived, once it has. */
  received?: string;
  by?: string;
  response?: string[];
  document?: string;
}

const today = () => isoDate(new Date());

/** The response from one of the case's consultees, matched on the Consultee record id. */
export function responseFor(caseId: string, consulteeId: string, consultation: Consultation): ConsulteeResponse {
  const consultee = data[applicationFor(caseId)]?.consultees.find(c => c.id === consulteeId);
  if (consultee?.status === 'No response needed') return { status: 'No response needed' };
  const received = consultee?.day != null ? addDays(consultation.started, consultee.day) : undefined;
  // Consultees can't send a response once the closing date has passed.
  if (consultee && received && received <= today() && received <= consultation.closing) {
    return {
      status: 'Responded',
      received,
      by: consultee.by,
      response: consultee.response,
      document: consultee.document,
    };
  }
  // Once the closing date has passed a consultee can no longer send anything, so
  // one who hasn't responded never will.
  return { status: today() > consultation.closing ? 'Did not respond' : 'Awaiting response' };
}

export interface PublicComment extends CdpComment {
  /** Stable record id: comment-1, comment-2… in the order CDP received them. */
  id: string;
  received: string;
}

/** The public comments that have arrived so far, oldest first. */
export function commentsFor(caseId: string, consultation: Consultation): PublicComment[] {
  const comments = data[applicationFor(caseId)]?.comments ?? [];
  return comments
    .map((comment, index) => ({
      ...comment,
      id: `comment-${index + 1}`,
      received: addDays(consultation.started, comment.day),
    }))
    .filter(comment => comment.received <= today())
    .sort((a, b) => a.received.localeCompare(b.received));
}

/** True once the consultee closing date has passed. */
export function consultationClosed(consultation: Consultation) {
  return today() > consultation.closing;
}
