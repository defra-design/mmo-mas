// src/utils/consultationCase.ts
// A case's consultation dates. Any case can be moved into consultation with the
// Start consultation task: its consultation starts that day, with the consultee
// period chosen on Prepare for consultation.
//
// Two cases start in consultation, with their dates worked out from today so
// they are always at the same point when demoed. MLA/2026/10006, Hayling Island
// groyne repairs, is mid-consultation: it started 11 days ago with the 14-day
// consultee period, so the closing date is 3 days away, and was submitted 34
// days ago (its case age). MLA/2026/10016, Bude outfall pipe repair, has closed:
// it started 20 days ago, so the closing date passed 6 days ago, and was
// submitted 43 days ago. (The design exploration in
// public/mockups/consultation-responses keeps fixed dates for its before,
// passed and extended scenarios.) The Extend consultee closing date task adds
// extensions that move the closing date on; in D365 a Power Automate flow
// updates the case's closing date when an extension is saved.
import type { ConsultationExtension, ConsultationExtensionsState, PrepForConsulteeMeta } from '../context/TaskContext';
import type { ConsultationsState } from './startConsultation';
import { CLOSED_CONSULTATION_CASE_ID, CONSULTATION_CASE_ID } from './cases';

export { CONSULTATION_CASE_ID };
export const CONSULTATION_PERIOD_DAYS = 14;
// Public comments close 21 days after the site notice goes up, taken as the
// day consultation starts (as on the Consultation responses tab).
export const PUBLIC_COMMENT_DAYS = 21;
const TODAY = isoDate(new Date());
// Days before today that each seeded case was submitted and started consultation.
const SEEDED: Record<string, { submitted: number; started: number }> = {
  [CONSULTATION_CASE_ID]: { submitted: 34, started: 11 },
  [CLOSED_CONSULTATION_CASE_ID]: { submitted: 43, started: 20 },
};

/** A seeded consultation case's submitted date (ISO), worked out from today. */
export function seededSubmitted(caseId: string) {
  const seeded = SEEDED[caseId];
  return seeded && addDays(TODAY, -seeded.submitted);
}
// Extensions are in 7-day blocks (CIP14).
export const EXTEND_BY_OPTIONS = ['7 days', '14 days', '21 days', '28 days'];

function parse(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDays(iso: string, days: number) {
  const date = parse(iso);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

/** The out-of-the-box D365 date format, DD/MM/YYYY. */
export function showDate(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export interface Consultation {
  started: string;
  periodDays: number;
  originalClosing: string;
  extensions: ConsultationExtension[];
  /** The closing date after every extension. */
  closing: string;
}

/** A case's consultation, or undefined if it hasn't started. Dates are ISO. */
export function consultationFor(
  caseId: string,
  state: {
    consultations: ConsultationsState;
    consultationExtensions: ConsultationExtensionsState;
    prepForConsulteeMeta: PrepForConsulteeMeta;
  },
): Consultation | undefined {
  const startedAt = state.consultations[caseId]?.startedAt;
  const seeded = SEEDED[caseId];
  if (!seeded && !startedAt) return undefined;
  const started = seeded ? addDays(TODAY, -seeded.started) : isoDate(new Date(startedAt!));
  const periodDays = seeded
    ? CONSULTATION_PERIOD_DAYS
    : parseInt(state.prepForConsulteeMeta.consultationPeriod, 10) || CONSULTATION_PERIOD_DAYS;
  const originalClosing = addDays(started, periodDays);
  const extensions = state.consultationExtensions[caseId] ?? [];
  return { started, periodDays, originalClosing, extensions, closing: currentClosingDate(extensions, originalClosing) };
}

/** Each extension with the closing date it set, in the order they were made. */
export function withNewClosingDates(extensions: ConsultationExtension[], originalClosing: string) {
  let closing = originalClosing;
  return extensions.map(extension => {
    closing = addDays(closing, extension.days);
    return { ...extension, newClosingDate: closing };
  });
}

export function currentClosingDate(extensions: ConsultationExtension[], originalClosing: string) {
  return extensions.reduce((closing, extension) => addDays(closing, extension.days), originalClosing);
}
