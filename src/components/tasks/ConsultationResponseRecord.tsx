// A Consultee record's form, opened full page from the Consultee responses
// subgrid on Review consultation responses. The consultee's response is
// read-only, copied in from CDP when it arrives; the caseworker records how
// they intend to proceed. Edits stay on the form until Save and close writes the
// record; the back arrow leaves without saving them.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Body1, Card, Link, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskValue from './TaskValue';
import TaskTextarea from './TaskTextarea';
import TaskChoice from './TaskChoice';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor, showDate } from '../../utils/consultationCase';
import { responseFor } from '../../utils/consultationResponses';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const FIELD_NAME = 'What is your position on this response';
const ACTION_FIELD = 'Will this response need a condition or an advisory';
// A single Choice with a Both option, as on Who needs to be told about this
// application, rather than a multi-select: it keeps Neither from being picked
// alongside the others without any form script.
// The chosen option shows word for word in the Condition or advisory column on
// the Consultee responses grid, so each one has to make sense on its own.
const actionOptions = ['Condition', 'Advisory', 'Condition and advisory', 'None'];

type Props = { caseId: string };

export default function ConsultationResponseRecord({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const { consulteeId = '' } = useParams<{ consulteeId: string }>();
  const consultee = (c.consultees[caseId] ?? []).find(row => row.id === consulteeId);
  const consultation = consultationFor(caseId, c);
  const [position, setPosition] = useState(c.consultationReview.responses[consulteeId] ?? '');
  const [dirty, setDirty] = useState(false);
  const [action, setAction] = useState(c.consultationReview.responseActions[consulteeId] ?? '');
  const [errors, setErrors] = useState<string[]>([]);
  const taskUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}/tasks/review-consultation-responses`;

  if (!consultee || !consultation) {
    return <div className={styles.page}>
      <FormCommandBar backTo={taskUrl} />
      <Card className={styles.headerCard}><Title3>Consultee not found</Title3></Card>
    </div>;
  }

  const response = responseFor(caseId, consulteeId, consultation);
  const responded = response.status === 'Responded';
  const save = () => {
    if (responded) {
      const missing = [!position.trim() && FIELD_NAME, !action && ACTION_FIELD].filter(Boolean) as string[];
      if (missing.length) return setErrors(missing);
      c.setResponsePosition(consulteeId, position, action);
    }
    navigate(taskUrl);
  };

  return (
    <div className={styles.page}>
      {errors.length > 0 && <FormNotification level="error">{notificationMessage(errors)}</FormNotification>}
      {!responded && <FormNotification level="info">
        {response.status === 'No response needed'
          ? 'This consultee was notified of the application and was not asked for advice.'
          : response.status === 'Did not respond'
            ? `This consultee did not respond by the consultee closing date of ${showDate(consultation.closing)}. There is no position to record.`
            : 'You can record your position once the consultee responds.'}
      </FormNotification>}
      <FormCommandBar backTo={taskUrl} saveLabel="Save and close" onSave={save} />

      <Card className={styles.headerCard}>
        <Title3>{consultee.organisation}<span className={styles.savedLabel}>- {dirty ? 'Unsaved' : 'Saved'}</span></Title3>
        <div><Body1>Consultee response</Body1></div>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Response</Text>
        <TaskRow label="Consultation type" locked><TaskValue>{consultee.consultationType}</TaskValue></TaskRow>
        {consultee.notes && <TaskRow label="Advice requested" locked top>
          <TaskValue preWrap>{consultee.notes}</TaskValue>
        </TaskRow>}
        <TaskRow label="Response status" locked>
          <TaskValue>{response.status}</TaskValue>
        </TaskRow>
        {responded && <>
          <TaskRow label="Responded by" locked><TaskValue>{response.by}</TaskValue></TaskRow>
          <TaskRow label="Date responded" locked><TaskValue>{showDate(response.received!)}</TaskValue></TaskRow>
          <TaskRow label="Response" locked top>
            <TaskValue preWrap multiline>{response.response?.join('\n\n')}</TaskValue>
          </TaskRow>
          {response.document && <TaskRow label="Supporting document" locked>
            <Link href="#" onClick={event => event.preventDefault()}>{response.document}</Link>
          </TaskRow>}
        </>}
      </Card>

      {responded && <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Your position</Text>
        <Text block className={styles.desc}>
          Say whether you agree with this response and why. If you disagree, contact the consultee
          before you record your position. Your position is part of the case record and you'll use
          it to write the consultation summary. You'll write any conditions and advisories later.
        </Text>
        <TaskRow label={`${FIELD_NAME}?`} required top>
          <TaskTextarea
            value={position}
            onChange={value => { setPosition(value); setDirty(true); setErrors(errors.filter(e => e !== FIELD_NAME)); }}
            error={errors.includes(FIELD_NAME) ? requiredMessage(FIELD_NAME) : undefined}
          />
        </TaskRow>
        <TaskRow label={`${ACTION_FIELD}?`} required>
          <TaskChoice
            value={action}
            options={actionOptions}
            onSelect={value => { setAction(value); setDirty(true); setErrors(errors.filter(e => e !== ACTION_FIELD)); }}
            error={errors.includes(ACTION_FIELD) ? requiredMessage(ACTION_FIELD) : undefined}
          />
        </TaskRow>
      </Card>}
    </div>
  );
}
