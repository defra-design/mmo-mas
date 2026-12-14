// Native D365 task form for reviewing what came back from consultation. The
// consultee responses and public comments are related records in read-only
// subgrids; each opens its own form, where the caseworker records
// how they intend to respond. A Two Options checkbox marks the task complete, as
// on Prepare for consultation: ticked → Done on save. Completing needs the
// consultation closed and everything received reviewed; in D365 an OnSave form
// script that checks the related records and sets the notification. The
// Overview section at the top gives the consultation's dates and counts.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Body1, Card, Checkbox, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import RecordSubgrid from '../RecordSubgrid';
import TaskRow from './TaskRow';
import ConsultationOverview from './ConsultationOverview';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor } from '../../utils/consultationCase';
import { consultationClosed } from '../../utils/consultationResponses';
import { commentReviewRows, consulteeReviewRows, reviewProgress } from '../../utils/consultationReview';

const COMPLETE_LABEL = 'Select to mark the task as complete';

type Props = { caseId: string };

export default function ReviewConsultationResponsesTask({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const consultation = consultationFor(caseId, c);
  const caseUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}`;
  const taskUrl = `${caseUrl}/tasks/review-consultation-responses`;
  const [completed, setCompleted] = useState(c.consultationReview.completed);
  const [dirty, setDirty] = useState(false);
  const [completeError, setCompleteError] = useState('');

  const save = () => {
    if (consultation && completed) {
      const { reviewed, total } = reviewProgress(caseId, c, consultation);
      if (!consultationClosed(consultation)) {
        return setCompleteError('You can mark the task as complete once the consultee closing date has passed.');
      }
      if (reviewed < total) {
        return setCompleteError('Record your position on every consultee response and public comment before you mark the task as complete.');
      }
    }
    if (consultation) c.setConsultationReviewCompleted(completed);
    navigate(caseUrl);
  };

  return (
    <div className={styles.page}>
      {!consultation && (
        <FormNotification level="read-only">
          This task is only available once consultation has started.
        </FormNotification>
      )}
      {completeError && <FormNotification level="error">{completeError}</FormNotification>}
      <FormCommandBar saveLabel="Save and close" onSave={save} backTo={caseUrl} />

      <Card className={styles.headerCard}>
        <Title3>Review consultation responses<span className={styles.savedLabel}>- {dirty ? 'Unsaved' : 'Saved'}</span></Title3>
        <div><Body1>Task</Body1></div>
      </Card>

      {consultation && <>
        <ConsultationOverview caseId={caseId} c={c} consultation={consultation} />

        <Card className={styles.sectionCard}>
          <Text block className={styles.sectionHeading}>Consultee responses</Text>
          <Body1 block className={styles.intro}>Record your position on each response.</Body1>
          <RecordSubgrid
            label="Consultee responses"
            caseId={caseId}
            selectable={false}
            columns={[
              // Sized to fit a 1440px screen without scrolling; spare space is shared out.
              { key: 'consultee', label: 'Consultee', width: 240, primary: true },
              { key: 'type', label: 'Consultation type', width: 170, choice: true },
              { key: 'status', label: 'Response status', width: 160, choice: true },
              { key: 'received', label: 'Date responded', width: 150, date: true },
              { key: 'action', label: 'Condition or advisory', width: 190, choice: true },
              { key: 'review', label: 'Your position', width: 140, choice: true },
            ]}
            rows={consulteeReviewRows(caseId, c, consultation)}
            defaultSort={{ key: 'consultee', dir: 'asc' }}
            onOpen={id => navigate(`${taskUrl}/consultees/${encodeURIComponent(id)}`)}
          />
        </Card>

        <Card className={styles.sectionCard}>
          <Text block className={styles.sectionHeading}>Public comments</Text>
          <Body1 block className={styles.intro}>Record your position on each comment.</Body1>
          <RecordSubgrid
            label="Public comments"
            caseId={caseId}
            selectable={false}
            columns={[
              { key: 'name', label: 'Name', width: 300, primary: true },
              { key: 'received', label: 'Date received', width: 190, date: true },
              { key: 'action', label: 'Condition or advisory', width: 190, choice: true },
              { key: 'review', label: 'Your position', choice: true },
            ]}
            rows={commentReviewRows(caseId, c, consultation)}
            defaultSort={{ key: 'received', dir: 'asc' }}
            onOpen={id => navigate(`${taskUrl}/comments/${id}`)}
          />
        </Card>
      </>}

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Complete task</Text>
        <TaskRow label={COMPLETE_LABEL} locked={!consultation}>
          <Checkbox
            aria-label={COMPLETE_LABEL}
            checked={completed}
            disabled={!consultation}
            onChange={(_, data) => {
              setCompleted(Boolean(data.checked));
              setDirty(true);
              setCompleteError('');
            }}
          />
        </TaskRow>
      </Card>
    </div>
  );
}
