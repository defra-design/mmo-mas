// A Public comment record's form, opened full page from the Public comments
// subgrid on Review consultation responses. The comment is read-only, copied in
// from CDP when it arrives. The caseworker either records how they intend to
// respond to this comment, or puts it under a theme and responds on the theme.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Body1, Card, Text, Title3 } from '@fluentui/react-components';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import TaskRow from './TaskRow';
import TaskValue from './TaskValue';
import TaskTextarea from './TaskTextarea';
import RecordLookup from './RecordLookup';
import QuickCreateThemeDrawer from './QuickCreateThemeDrawer';
import { TagRegular } from '@fluentui/react-icons';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor, showDate } from '../../utils/consultationCase';
import { commentsFor } from '../../utils/consultationResponses';
import { notificationMessage, requiredMessage } from '../../utils/validationMessages';

const FIELD_NAME = 'What is your position on this comment';

type Props = { caseId: string };

export default function PublicCommentRecord({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const { commentId = '' } = useParams<{ commentId: string }>();
  const consultation = consultationFor(caseId, c);
  const comment = consultation && commentsFor(caseId, consultation).find(item => item.id === commentId);
  const [draft, setDraft] = useState(c.consultationReview.comments[commentId] ?? { position: '', themeId: '' });
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState(false);
  const [creating, setCreating] = useState(false);
  const taskUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}/tasks/review-consultation-responses`;
  const { themes } = c.consultationReview;
  const theme = themes.find(t => t.id === draft.themeId);

  if (!comment) {
    return <div className={styles.page}>
      <FormCommandBar backTo={taskUrl} />
      <Card className={styles.headerCard}><Title3>Comment not found</Title3></Card>
    </div>;
  }

  const change = (next: typeof draft) => { setDraft(next); setDirty(true); setError(false); };
  // A comment under a theme is reviewed through the theme, so it has no position
  // of its own: only an optional one on anything the theme does not cover.
  const save = () => {
    if (!theme && !draft.position.trim()) return setError(true);
    c.saveCommentReview(commentId, theme ? { ...draft, position: '' } : { ...draft, extra: '' });
    navigate(taskUrl);
  };

  return (
    <div className={styles.page}>
      {error && <FormNotification level="error">{notificationMessage([FIELD_NAME])}</FormNotification>}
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
        <Text block className={styles.desc}>
          If this comment is about the same topic as other comments, choose a theme. Otherwise,
          record your position on this comment.
        </Text>
        <TaskRow label="Choose a theme, if one applies">
          <RecordLookup
            value={theme?.name ?? ''}
            options={themes.map(t => t.name)}
            singular="Public comment theme"
            plural="Public comment themes"
            icon={<TagRegular />}
            onSelect={name => change({ ...draft, themeId: themes.find(t => t.name === name)?.id ?? '' })}
            onOpen={() => theme && navigate(`${taskUrl}/themes/${theme.id}`)}
            onNew={() => setCreating(true)}
          />
        </TaskRow>
        {/* A Quick View form of the chosen theme: read-only, shown only when a
            theme is chosen, and it follows the lookup if the theme changes. */}
        {theme && <TaskRow label="Position recorded on the theme" locked top>
          <TaskValue preWrap>{theme.position || 'Not added yet. Add it on the theme.'}</TaskValue>
        </TaskRow>}
        {theme && <TaskRow label="Your position on anything the theme does not cover" top>
          <TaskTextarea value={draft.extra ?? ''} onChange={value => change({ ...draft, extra: value })} />
        </TaskRow>}
        {!theme && <TaskRow label="What is your position on this comment?" required top>
          <TaskTextarea
            value={draft.position}
            onChange={value => change({ ...draft, position: value })}
            error={error ? requiredMessage(FIELD_NAME) : undefined}
          />
        </TaskRow>}
      </Card>

      {/* Quick create saves the theme straight away, as D365 does; the comment
          itself stays unsaved until Save and close. */}
      {creating && <QuickCreateThemeDrawer
        onCancel={() => setCreating(false)}
        onSave={created => {
          c.saveTheme(created);
          change({ ...draft, themeId: created.id });
          setCreating(false);
        }}
      />}
    </div>
  );
}
