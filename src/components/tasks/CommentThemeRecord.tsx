// A Public comment theme record's form, opened full page from the Public
// comment themes subgrid on Review consultation responses (or new, from Add
// theme). The caseworker names the theme and records one response for every
// comment under it; the comments are listed in a read-only subgrid.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Body1, Card, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import RecordSubgrid from '../RecordSubgrid';
import TaskRow from './TaskRow';
import TaskTextarea from './TaskTextarea';
import TaskTextInput from './TaskTextInput';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor } from '../../utils/consultationCase';
import { commentReviewRows } from '../../utils/consultationReview';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const NAME_FIELD = 'Theme name';

type Props = { caseId: string };

export default function CommentThemeRecord({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const { themeId = 'new' } = useParams<{ themeId: string }>();
  const existing = c.consultationReview.themes.find(t => t.id === themeId);
  const [draft, setDraft] = useState(existing ?? { id: crypto.randomUUID(), name: '', position: '' });
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState(false);
  const taskUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}/tasks/review-consultation-responses`;
  const consultation = consultationFor(caseId, c);
  const comments = consultation
    ? commentReviewRows(caseId, c, consultation).filter(row => c.consultationReview.comments[row.id]?.themeId === draft.id)
    : [];

  const change = (field: 'name' | 'position', value: string) => {
    setDraft({ ...draft, [field]: value });
    setDirty(true);
    if (field === 'name') setError(false);
  };
  // A new theme needs only its name, so comments can be grouped before the
  // caseworker decides how to respond.
  const save = () => {
    if (!draft.name.trim()) return setError(true);
    c.saveTheme(draft);
    navigate(taskUrl);
  };

  return (
    <div className={styles.page}>
      {error && <FormNotification level="error">{notificationMessage([NAME_FIELD])}</FormNotification>}
      <FormCommandBar backTo={taskUrl} saveLabel="Save and close" onSave={save} />

      <Card className={styles.headerCard}>
        <Title3>
          {existing ? existing.name : 'New Public comment theme'}
          <span className={styles.savedLabel}>- {dirty || !existing ? 'Unsaved' : 'Saved'}</span>
        </Title3>
        <div><Body1>Public comment theme</Body1></div>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Your position</Text>
        <Text block className={styles.desc}>
          Your position covers every comment in this theme. You can add it once you've grouped
          the comments.
        </Text>
        <TaskRow label={NAME_FIELD} required>
          <TaskTextInput value={draft.name} onChange={value => change('name', value)}
            error={error ? requiredMessage(NAME_FIELD) : undefined} />
        </TaskRow>
        <TaskRow label="What is your position on the comments in this theme?" top>
          <TaskTextarea value={draft.position} onChange={value => change('position', value)} />
        </TaskRow>
      </Card>

      <Card className={styles.sectionCard}>
        <Text block className={styles.sectionHeading}>Public comments</Text>
        <RecordSubgrid
          label="Public comments in this theme"
          caseId={`${caseId}:${draft.id}`}
          columns={[
            { key: 'name', label: 'Name', width: 260, primary: true },
            { key: 'received', label: 'Date received', date: true },
          ]}
          rows={comments}
          defaultSort={{ key: 'received', dir: 'asc' }}
          onOpen={id => navigate(`${taskUrl}/comments/${id}`)}
        />
      </Card>
    </div>
  );
}
