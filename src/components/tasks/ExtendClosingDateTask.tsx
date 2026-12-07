// src/components/tasks/ExtendClosingDateTask.tsx
// Task form for "Extend consultee closing date", an optional task on a case in
// consultation (it appears once Start consultation is done). With kind
// "applicant" it is "Extend time to respond to consultation summary", the same form for the
// applicant's closing date for responding to the consultation summary (it
// appears once the summary is sent). The consultation dates are read-only. Once
// there is an extension, Consultation period becomes Original consultation
// period, Original closing date is added, and Consultee closing date becomes
// New closing date (always the current date): separate columns shown and
// hidden by a business rule, as a label can't change. Each extension is a related Consultation extension record, added on its own page
// from the Extensions subgrid. Its status is Optional, then Extended.
import { Navigate, useNavigate } from 'react-router-dom';
import { makeStyles, shorthands, tokens, Body1, Card, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskValue from './TaskValue';
import TaskHint from './TaskHint';
import ExtensionsGrid from './ExtensionsGrid';
import { useCaseTasks } from '../../context/TaskContext';
import { isoDate, showDate, withNewClosingDates } from '../../utils/consultationCase';
import { EXTENSION_TASK_SLUG, closingDatesFor } from '../../utils/closingDateExtensions';
import type { ExtensionKind } from '../../utils/closingDateExtensions';

const useStyles = makeStyles({
  page: { backgroundColor: tokens.colorNeutralBackground2, display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalM },
  headerCard: { ...shorthands.padding(tokens.spacingVerticalL, tokens.spacingHorizontalXL) },
  sectionCard: {
    ...shorthands.padding(tokens.spacingVerticalXL, tokens.spacingHorizontalXL),
    display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalL,
  },
  sectionHeading: { fontSize: tokens.fontSizeBase400, fontWeight: tokens.fontWeightSemibold },
  savedLabel: {
    marginLeft: tokens.spacingHorizontalXS, fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightRegular, color: tokens.colorNeutralForeground2,
  },
  desc: { color: tokens.colorNeutralForeground2 },
  list: { margin: 0, paddingLeft: tokens.spacingHorizontalXL, display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalXS },
});

// Each column is its own field in D365, so each kind has its own labels.
const TEXT = {
  consultee: {
    title: 'Extend consultee closing date',
    section: 'Consultation',
    started: 'Consultation started',
    period: 'Consultation period',
    closing: 'Consultee closing date',
    passed: 'The consultee closing date passed on',
  },
  applicant: {
    title: 'Extend time to respond to consultation summary',
    section: 'Time to respond',
    started: 'Summary sent',
    period: 'Response period',
    closing: 'Summary response closing date',
    passed: 'The summary response closing date passed on',
  },
};

type Props = { caseId: string; kind?: ExtensionKind };

export default function ExtendClosingDateTask({ caseId, kind = 'consultee' }: Props) {
  const styles = useStyles();
  const navigate = useNavigate();
  const dates = closingDatesFor(kind, caseId, useCaseTasks(caseId));
  const caseUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}`;
  // Only a case in consultation, or with the summary sent, has a date to extend.
  if (!dates) return <Navigate to={caseUrl} replace />;
  const text = TEXT[kind];
  const { extensions, started, periodDays, originalClosing, closing: closingDate } = dates;
  const extended = extensions.length > 0;
  const passed = isoDate(new Date()) > closingDate;
  const taskUrl = `${caseUrl}/tasks/${EXTENSION_TASK_SLUG[kind]}`;
  const date = (label: string, value: string) => (
    <TaskRow label={label} locked><TaskValue>{value}</TaskValue></TaskRow>
  );

  return (
    <div className={styles.page}>
      {passed && (
        <FormNotification level="info">
          {text.passed} {showDate(closingDate)}. You can still extend it.
        </FormNotification>
      )}
      <FormCommandBar saveLabel="Save and close" onSave={() => navigate(caseUrl)} backTo={caseUrl} />

      <Card className={styles.headerCard}>
        <Title3>{text.title}<span className={styles.savedLabel}>- Saved</span></Title3>
        <div><Body1>Task</Body1></div>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>{text.section}</Text>
        {kind === 'applicant' && (
          <Text block className={styles.desc}>
            Extend the closing date if the applicant asks for more time to respond to the
            consultation summary. You can extend it more than once, including after it has passed.
          </Text>
        )}
        {date(text.started, showDate(started))}
        {date(extended ? `Original ${text.period.toLowerCase()}` : text.period, `${periodDays} days`)}
        {extended && date('Original closing date', showDate(originalClosing))}
        {date(extended ? 'New closing date' : text.closing, showDate(closingDate))}
        {kind === 'consultee' && <TaskHint title="Help with extending the closing date">
          <Text block>
            Extend the closing date if a consultee asks for more time, or if you decide more time is
            needed. You can extend it more than once, including after it has passed.
          </Text>
          <ul className={styles.list}>
            <li>The new closing date applies to every consultee on this case, not just the one who asked.</li>
            <li>We do not email consultees when you extend the closing date. If a consultee asked for more time, tell them the new date.</li>
            <li>
              To see who has responded, go to the Consultation responses tab.
            </li>
          </ul>
        </TaskHint>}
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Extensions</Text>
        <div>
          <ExtensionsGrid
            caseId={caseId}
            kind={kind}
            rows={withNewClosingDates(extensions, originalClosing)}
            onAdd={() => navigate(`${taskUrl}/extensions/new`)}
            onOpen={id => navigate(`${taskUrl}/extensions/${id}`)}
          />
        </div>
      </Card>
    </div>
  );
}
