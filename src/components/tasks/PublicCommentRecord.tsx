// A Public comment record's form, opened full page from the Public comments
// subgrid on Review consultation responses. The comment is read-only, copied in
// from CDP when it arrives. The caseworker either records how they intend to
// respond to this comment, or puts it under one or more themes and responds on
// the themes. In D365 the themes are 3 lookups (Theme, Second theme, Third
// theme): a business rule shows the next one once the one above is filled.
import { Fragment, useState } from 'react';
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
import { MAX_COMMENT_THEMES, useCaseTasks } from '../../context/TaskContext';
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
  const [draft, setDraft] = useState(c.consultationReview.comments[commentId] ?? { position: '', themeIds: [] });
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState(false);
  // The theme lookup (by position) whose "+ New" opened Quick create, or null.
  const [creating, setCreating] = useState<number | null>(null);
  const taskUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}/tasks/review-consultation-responses`;
  const { themes } = c.consultationReview;
  // One entry per theme lookup: the chosen theme, or undefined while empty.
  const slots = Array.from({ length: MAX_COMMENT_THEMES }, (_, i) => themes.find(t => t.id === draft.themeIds[i]));
  const chosen = slots.filter(slot => slot !== undefined);
  const hasTheme = chosen.length > 0;

  if (!comment) {
    return <div className={styles.page}>
      <FormCommandBar backTo={taskUrl} />
      <Card className={styles.headerCard}><Title3>Comment not found</Title3></Card>
    </div>;
  }

  const change = (next: typeof draft) => { setDraft(next); setDirty(true); setError(false); };
  const setSlot = (index: number, themeId: string) => {
    const ids = slots.map(slot => slot?.id ?? '');
    ids[index] = themeId;
    change({ ...draft, themeIds: ids });
  };
  // A comment under a theme is reviewed through its themes, so it has no position
  // of its own: only an optional one on anything the themes do not cover.
  const save = () => {
    if (!hasTheme && !draft.position.trim()) return setError(true);
    const themeIds = chosen.map(theme => theme.id);
    c.saveCommentReview(commentId, hasTheme ? { ...draft, themeIds, position: '' } : { ...draft, themeIds, extra: '' });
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
          If this comment is about the same topic as other comments, choose a theme. You can
          choose up to 3 themes. Otherwise, record your position on this comment.
        </Text>
        {slots.map((theme, index) => {
          // A business rule shows the next lookup once the one above has a theme.
          if (index > 0 && !slots[index - 1] && !theme) return null;
          const taken = slots.filter((other, i) => other && i !== index).map(other => other!.id);
          return <Fragment key={index}>
            <TaskRow label={index === 0 ? 'Choose a theme, if one applies' : 'Choose another theme, if one applies'}>
              <RecordLookup
                value={theme?.name ?? ''}
                options={themes.filter(t => !taken.includes(t.id)).map(t => t.name)}
                singular="Public comment theme"
                plural="Public comment themes"
                icon={<TagRegular />}
                onSelect={name => setSlot(index, themes.find(t => t.name === name)?.id ?? '')}
                onOpen={() => theme && navigate(`${taskUrl}/themes/${theme.id}`)}
                onNew={() => setCreating(index)}
              />
            </TaskRow>
            {/* A Quick View form of the chosen theme: read-only, shown only when a
                theme is chosen, and it follows the lookup if the theme changes. */}
            {theme && <TaskRow label="Position recorded on this theme" locked top>
              <TaskValue preWrap>{theme.position || 'Not added yet. Add it on the theme.'}</TaskValue>
            </TaskRow>}
          </Fragment>;
        })}
        {hasTheme && <TaskRow label={`Your position on anything ${chosen.length > 1 ? 'these themes do' : 'the theme does'} not cover`} top>
          <TaskTextarea value={draft.extra ?? ''} onChange={value => change({ ...draft, extra: value })} />
        </TaskRow>}
        {!hasTheme && <TaskRow label="What is your position on this comment?" required top>
          <TaskTextarea
            value={draft.position}
            onChange={value => change({ ...draft, position: value })}
            error={error ? requiredMessage(FIELD_NAME) : undefined}
          />
        </TaskRow>}
      </Card>

      {/* Quick create saves the theme straight away, as D365 does; the comment
          itself stays unsaved until Save and close. */}
      {creating !== null && <QuickCreateThemeDrawer
        onCancel={() => setCreating(null)}
        onSave={created => {
          c.saveTheme(created);
          setSlot(creating, created.id);
          setCreating(null);
        }}
      />}
    </div>
  );
}
