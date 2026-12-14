// A Public comment record's form, opened full page from the Public comments
// subgrid on Review consultation responses. The comment is read-only, copied in
// from CDP when it arrives. The caseworker records how they intend to respond
// to it. (Grouping comments under themes was removed for MVP in December 2026:
// see public/mockups/public-comment-themes.)
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Body1, Card, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskValue from './TaskValue';
import TaskTextarea from './TaskTextarea';
import TaskChoice from './TaskChoice';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor, showDate } from '../../utils/consultationCase';
import { commentsFor } from '../../utils/consultationResponses';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const FIELD_NAME = 'What is your position on this comment';
const ACTION_FIELD = 'Will this comment need a condition or an advisory';
// The same choice as on a consultee response, shown word for word in the
// Condition or advisory column on the Public comments grid.
const actionOptions = ['Condition', 'Advisory', 'Condition and advisory', 'None'];

type Props = { caseId: string };

export default function PublicCommentRecord({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const { commentId = '' } = useParams<{ commentId: string }>();
  const consultation = consultationFor(caseId, c);
  const comment = consultation && commentsFor(caseId, consultation).find(item => item.id === commentId);
  const [draft, setDraft] = useState(c.consultationReview.comments[commentId] ?? { position: '', action: '' });
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const taskUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}/tasks/review-consultation-responses`;

  if (!comment) {
    return <div className={styles.page}>
      <FormCommandBar backTo={taskUrl} />
      <Card className={styles.headerCard}><Title3>Comment not found</Title3></Card>
    </div>;
  }

  // A field's message goes as soon as it has a value.
  const change = (next: typeof draft, field: string) => {
    setDraft(next); setDirty(true); setErrors(errors.filter(e => e !== field));
  };
  const save = () => {
    const missing = [!draft.position.trim() && FIELD_NAME, !draft.action && ACTION_FIELD].filter(Boolean) as string[];
    if (missing.length) return setErrors(missing);
    c.saveCommentReview(commentId, draft);
    navigate(taskUrl);
  };

  return (
    <div className={styles.page}>
      {errors.length > 0 && <FormNotification level="error">{notificationMessage(errors)}</FormNotification>}
      <FormCommandBar backTo={taskUrl} saveLabel="Save and close" onSave={save} />

      <Card className={styles.headerCard}>
        <Title3>{comment.name}<span className={styles.savedLabel}>- {dirty ? 'Unsaved' : 'Saved'}</span></Title3>
        <div><Body1>Public comment</Body1></div>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Comment</Text>
        <TaskRow label="Name" locked><TaskValue>{comment.name}</TaskValue></TaskRow>
        <TaskRow label="Email address" locked><TaskValue>{comment.email}</TaskValue></TaskRow>
        <TaskRow label="Date received" locked><TaskValue>{showDate(comment.received)}</TaskValue></TaskRow>
        <TaskRow label="Comment" locked top><TaskValue preWrap multiline>{comment.text}</TaskValue></TaskRow>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Your position</Text>
        <TaskRow label="What is your position on this comment?" required top>
          <TaskTextarea
            value={draft.position}
            onChange={value => change({ ...draft, position: value }, FIELD_NAME)}
            error={errors.includes(FIELD_NAME) ? requiredMessage(FIELD_NAME) : undefined}
          />
        </TaskRow>
        <TaskRow label={`${ACTION_FIELD}?`} required>
          <TaskChoice
            value={draft.action}
            options={actionOptions}
            onSelect={value => change({ ...draft, action: value }, ACTION_FIELD)}
            error={errors.includes(ACTION_FIELD) ? requiredMessage(ACTION_FIELD) : undefined}
          />
        </TaskRow>
      </Card>
    </div>
  );
}
