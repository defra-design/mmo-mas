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
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Body1, Card, Checkbox, Text, Title3, makeStyles, tokens } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskTextarea from './TaskTextarea';
import TaskFieldLabel from './TaskFieldLabel';
import FieldDecorations from './FieldDecorations';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor, isoDate, showDate } from '../../utils/consultationCase';
import { compiledPositions, summariseConsultationStatus } from '../../utils/consultationReview';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const FIELD_NAME = 'Consultation summary';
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
  const [completed, setCompleted] = useState(saved.completed);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState(false);
  const caseUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}`;

  // The summary is only required to send it, so a draft can be saved part-way.
  const save = () => {
    if (!locked) {
      if (completed && !summary.trim()) return setError(true);
      c.saveConsultationSummary({ summary, completed, sentOn: completed ? isoDate(new Date()) : '' });
    }
    navigate(caseUrl);
  };

  return (
    <div className={styles.page}>
      {error && <FormNotification level="error">{notificationMessage([FIELD_NAME])}</FormNotification>}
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

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Summary for the applicant</Text>
        <Body1 block className={styles.intro}>
          Summarise the consultee responses and public comments received. The applicant will be
          able to read this and respond.
          {!cannotStart && ' Your positions are for the case record and are not sent.'}
        </Body1>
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
                  onChange={value => { setSummary(value); setDirty(true); setError(false); }}
                  error={error ? requiredMessage(FIELD_NAME) : undefined}
                />
              </div>
            </div>}
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Complete task</Text>
        <Body1 block>The summary will be sent to the applicant when you mark the task as complete. You cannot change it after it has been sent.</Body1>
        <TaskRow label={COMPLETE_LABEL} locked={locked}>
          <Checkbox
            aria-label={COMPLETE_LABEL}
            checked={completed}
            disabled={locked}
            onChange={(_, data) => { setCompleted(Boolean(data.checked)); setDirty(true); setError(false); }}
          />
        </TaskRow>
      </Card>
    </div>
  );
}
