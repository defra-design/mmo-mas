// Native D365 task form for the decision to grant or refuse the licence. It can
// start once the applicant has responded to the consultation summary, or the
// closing date has passed. Their response is shown read-only, as it arrives from
// CDP, above the caseworker's fields.
// As on Summarise consultation, the fields only become required when the task
// is ticked as complete (a business rule), so a draft can be saved part-way.
// Like the other tasks, it stays editable once complete.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Body1, Card, Checkbox, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskValue from './TaskValue';
import TaskChoice from './TaskChoice';
import TaskTextarea from './TaskTextarea';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { isoDate, showDate } from '../../utils/consultationCase';
import { DECISION_OPTIONS, applicantResponseFor, recordDecisionStatus } from '../../utils/recordDecision';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const DECISION = 'What is your decision';
const REASONS = 'Give the reasons for your decision';
const COMPLETE_LABEL = 'Select to mark the task as complete';

type Props = { caseId: string };

export default function RecordDecisionTask({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const saved = c.decisionForm;
  const response = applicantResponseFor(caseId, c);
  const status = recordDecisionStatus(caseId, c);
  const cannotStart = status === 'Cannot start yet' || status === 'Awaiting applicant';
  const locked = cannotStart;
  const [form, setForm] = useState(saved);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const caseUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}`;

  const change = (next: Partial<typeof form>) => { setForm({ ...form, ...next }); setDirty(true); setErrors([]); };
  const save = () => {
    if (!locked) {
      const missing = form.completed
        ? [!form.decision && DECISION, !form.reasons.trim() && REASONS].filter((f): f is string => Boolean(f))
        : [];
      if (missing.length) return setErrors(missing);
      c.saveDecision({ ...form, recordedOn: form.completed ? isoDate(new Date()) : '' });
    }
    navigate(caseUrl);
  };

  // A Choice column on the case, set by the flow that takes in the response.
  const responseText = !response ? ''
    : response.status === 'Responded' ? (response.comment ? 'Commented' : 'No comments')
    : response.status === 'Did not respond' ? 'Did not respond'
    : 'Waiting for a response';

  const waitingMessage = response
    ? `You cannot start this task until the applicant responds to the consultation summary, or the closing date of ${showDate(response.deadline)} passes.`
    : 'You cannot start this task until you complete the Summarise consultation task.';

  return (
    <div className={styles.page}>
      {errors.length > 0 && <FormNotification level="error">{notificationMessage(errors)}</FormNotification>}
      {cannotStart && <FormNotification level="read-only">{waitingMessage}</FormNotification>}
      <FormCommandBar saveLabel="Save and close" onSave={save} backTo={caseUrl} />

      <Card className={styles.headerCard}>
        <Title3>Record decision<span className={styles.savedLabel}>- {dirty ? 'Unsaved' : 'Saved'}</span></Title3>
        <div><Body1>Task</Body1></div>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Applicant's response to the consultation summary</Text>
        <TaskRow label="Date summary sent" locked><TaskValue>{c.consultationSummaryForm.sentOn ? showDate(c.consultationSummaryForm.sentOn) : ''}</TaskValue></TaskRow>
        <TaskRow label="Closing date" locked><TaskValue>{response ? showDate(response.deadline) : ''}</TaskValue></TaskRow>
        <TaskRow label="Response" locked><TaskValue>{responseText}</TaskValue></TaskRow>
        {response?.status === 'Responded' && <>
          <TaskRow label="Date responded" locked><TaskValue>{showDate(response.received)}</TaskValue></TaskRow>
          {response.comment && <TaskRow label="Applicant's comments" locked top><TaskValue preWrap multiline>{response.comment}</TaskValue></TaskRow>}
        </>}
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Your decision</Text>
        <Text block className={styles.desc}>
          Decide whether to grant or refuse the licence, based on the consultation, the applicant's
          response and your assessments. Your reasons are for the case record and are not sent to
          the applicant.
        </Text>
        <TaskRow label={`${DECISION}?`} required={form.completed} locked={locked}>
          <TaskChoice
            value={form.decision}
            options={DECISION_OPTIONS}
            locked={locked}
            onSelect={decision => change({ decision })}
            error={errors.includes(DECISION) ? requiredMessage(DECISION) : undefined}
          />
        </TaskRow>
        <TaskRow label={REASONS} required={form.completed} locked={locked} top>
          <TaskTextarea
            value={form.reasons}
            locked={locked}
            onChange={reasons => change({ reasons })}
            error={errors.includes(REASONS) ? requiredMessage(REASONS) : undefined}
          />
        </TaskRow>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Complete task</Text>
        <TaskRow label={COMPLETE_LABEL} locked={locked}>
          <Checkbox
            aria-label={COMPLETE_LABEL}
            checked={form.completed}
            disabled={locked}
            onChange={(_, data) => change({ completed: Boolean(data.checked) })}
          />
        </TaskRow>
      </Card>
    </div>
  );
}
