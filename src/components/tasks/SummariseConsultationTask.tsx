// Native D365 task form for the consultation summary that goes to the
// applicant. It can start once Review consultation responses is complete. A
// two-column section puts the positions recorded there, read-only and in full,
// beside the summary, so the caseworker can write it without leaving the page.
// The summary itself starts empty, because positions are internal and written
// for the case record, not for the applicant. Labels sit above the fields, as
// a D365 form can set them.
// A Two Options checkbox marks the task complete, as on Public register: ticked
// and saved, the task is Done and a flow sends the summary to the applicant.
// From then on the task opens read-only, as the summary has gone.
// First, the caseworker chooses how long the applicant has to respond:
// 7, 14 or 21 days (the Consultation period field, reused, with no default). They
// can extend it afterwards on Extend time to respond to consultation summary. It sits above the
// summary, as on Prepare for consultation, so the closing date can go in it.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Body1, Card, Checkbox, Text, Title3, makeStyles, tokens } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskTextarea from './TaskTextarea';
import TaskValue from './TaskValue';
import ConsultationPeriodSection from './ConsultationPeriodSection';
import TaskFieldLabel from './TaskFieldLabel';
import FieldDecorations from './FieldDecorations';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { addDays, consultationFor, isoDate, showDate } from '../../utils/consultationCase';
import { RESPONSE_PERIODS, applicantDeadlineFor } from '../../utils/recordDecision';
import { compiledPositions, summariseConsultationStatus } from '../../utils/consultationReview';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const FIELD_NAME = 'Consultation summary';
const DAYS_LABEL = 'Days for the applicant to respond';
const COMPLETE_LABEL = 'Select to mark the task as complete';
const ROWS = 22;

const useStyles = makeStyles({
  columns: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: tokens.spacingHorizontalXXL,
  },
  column: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalS, minWidth: 0 },
  label: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalXS },
});

type Props = { caseId: string };

export default function SummariseConsultationTask({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const own = useStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const consultation = consultationFor(caseId, c);
  const status = summariseConsultationStatus(caseId, c);
  const saved = c.consultationSummaryForm;
  const cannotStart = status === 'Cannot start yet';
  const sent = saved.completed;
  const locked = cannotStart || sent;
  const [summary, setSummary] = useState(saved.summary);
  const [responseDays, setResponseDays] = useState(saved.responseDays);
  const [completed, setCompleted] = useState(saved.completed);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const caseUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}`;

  // The summary is only required to send it, so a draft can be saved part-way.
  const save = () => {
    if (!locked) {
      const missing = completed
        ? [!summary.trim() && FIELD_NAME, !responseDays && DAYS_LABEL].filter((f): f is string => Boolean(f))
        : [];
      if (missing.length) return setErrors(missing);
      c.saveConsultationSummary({ summary, responseDays, completed, sentOn: completed ? isoDate(new Date()) : '', responseReceived: '' });
    }
    navigate(caseUrl);
  };

  return (
    <div className={styles.page}>
      {errors.length > 0 && <FormNotification level="error">{notificationMessage(errors)}</FormNotification>}
      {cannotStart && <FormNotification level="read-only">
        You cannot start this task until you complete the Review consultation responses task.
      </FormNotification>}
      {sent && <FormNotification level="read-only">
        This summary was sent to the applicant on {showDate(saved.sentOn)}.
      </FormNotification>}
      <FormCommandBar saveLabel="Save and close" onSave={save} backTo={caseUrl} />

      <Card className={styles.headerCard}>
        <Title3>Summarise consultation<span className={styles.savedLabel}>- {dirty ? 'Unsaved' : 'Saved'}</span></Title3>
        <div><Body1>Task</Body1></div>
      </Card>

      <ConsultationPeriodSection
        heading="Time to respond"
        label={DAYS_LABEL}
        options={RESPONSE_PERIODS}
        value={responseDays}
        locked={locked}
        required={completed}
        error={errors.includes(DAYS_LABEL) ? requiredMessage(DAYS_LABEL) : undefined}
        onSelect={value => { setResponseDays(value); setDirty(true); setErrors([]); }}
      >
        <TaskRow label="Applicant response closing date" locked>
          <TaskValue>{sent
            ? showDate(applicantDeadlineFor(caseId, c)?.closing ?? '')
            : parseInt(responseDays, 10) ? showDate(addDays(isoDate(new Date()), parseInt(responseDays, 10))) : ''}</TaskValue>
        </TaskRow>
      </ConsultationPeriodSection>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Summary for the applicant</Text>
        <Body1 block className={styles.intro}>
          Write a summary for the applicant of what the consultation responses mean for them: the
          issues raised and why they matter, any information or action we need from them, and any
          conditions or mitigation we expect to add if we grant the licence.
        </Body1>
        <Body1 block className={styles.intro}>
          The applicant will get your summary with the full responses. Names and addresses are
          removed from the responses.
        </Body1>
        {!cannotStart && <Body1 block className={styles.intro}>
          Your positions are here to help you write the summary. They are not sent to the applicant.
        </Body1>}
        {cannotStart || !consultation
          ? <TaskRow label={FIELD_NAME} locked top>
              <TaskTextarea value={summary} rows={12} locked onChange={() => {}} />
            </TaskRow>
          : <div className={own.columns}>
              <div className={own.column}>
                <span className={own.label}><TaskFieldLabel>Your positions</TaskFieldLabel><FieldDecorations locked /></span>
                <TaskTextarea value={compiledPositions(caseId, c, consultation)} rows={ROWS} locked onChange={() => {}} />
              </div>
              <div className={own.column}>
                <span className={own.label}>
                  <TaskFieldLabel>{FIELD_NAME}</TaskFieldLabel><FieldDecorations required={completed} locked={locked} />
                </span>
                <TaskTextarea
                  value={summary}
                  rows={ROWS}
                  locked={locked}
                  onChange={value => { setSummary(value); setDirty(true); setErrors([]); }}
                  error={errors.includes(FIELD_NAME) ? requiredMessage(FIELD_NAME) : undefined}
                />
              </div>
            </div>}
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Complete task</Text>
        <Body1 block>The summary and the full responses will be sent to the applicant when you mark the task as complete. You cannot change them after they have been sent.</Body1>
        <TaskRow label={COMPLETE_LABEL} locked={locked}>
          <Checkbox
            aria-label={COMPLETE_LABEL}
            checked={completed}
            disabled={locked}
            onChange={(_, data) => { setCompleted(Boolean(data.checked)); setDirty(true); setErrors([]); }}
          />
        </TaskRow>
      </Card>
    </div>
  );
}
