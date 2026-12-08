// Native D365 task form for reviewing what came back from consultation. The
// consultee responses, public comments and public comment themes are related records
// in read-only subgrids; each opens its own form, where the caseworker records
// how they intend to respond. A Two Options checkbox marks the task complete, as
// on Prepare for consultation: ticked → Done on save. Completing needs the
// consultation closed and everything received reviewed; in D365 an OnSave form
// script that checks the related records and sets the notification.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Body1, Button, Card, Checkbox, Text, Title3 } from '@fluentui/react-components';
import { AddRegular, DeleteRegular, TagDismissRegular, TagRegular } from '@fluentui/react-icons';
import FormCommandBar from '../FormCommandBar';
import FormNotification from '../FormNotification';
import CaseDialogShell from '../CaseDialogShell';
import RecordSubgrid from '../RecordSubgrid';
import CommentThemeDialog from './CommentThemeDialog';
import TaskRow from './TaskRow';
import { useConsultationFormStyles } from './consultationFormStyles';
import { useCaseTasks } from '../../context/TaskContext';
import { consultationFor, showDate } from '../../utils/consultationCase';
import { consultationClosed } from '../../utils/consultationResponses';
import { commentReviewRows, consulteeReviewRows, reviewProgress, themeRows } from '../../utils/consultationReview';

const COMPLETE_LABEL = 'Select to mark the task as complete';

type Props = { caseId: string };

export default function ReviewConsultationResponsesTask({ caseId }: Props) {
  const styles = useConsultationFormStyles();
  const navigate = useNavigate();
  const c = useCaseTasks(caseId);
  const consultation = consultationFor(caseId, c);
  const [editing, setEditing] = useState<{ ids: string[]; done: () => void } | null>(null);
  const [removing, setRemoving] = useState<{ ids: string[]; done: () => void } | null>(null);
  const [untheming, setUntheming] = useState<{ ids: string[]; done: () => void } | null>(null);
  const caseUrl = `/receive-assess/cases/${encodeURIComponent(caseId)}`;
  const taskUrl = `${caseUrl}/tasks/review-consultation-responses`;
  const themes = consultation ? themeRows(caseId, c, consultation) : [];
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
        <Card className={styles.sectionCard}>
          <Text block className={styles.sectionHeading}>Consultee responses</Text>
          <Body1 block className={styles.intro}>
            {consultationClosed(consultation)
              ? `The consultee closing date was ${showDate(consultation.closing)}.`
              : `The consultee closing date is ${showDate(consultation.closing)}. You can record your position on each response as it arrives.`}
          </Body1>
          <RecordSubgrid
            label="Consultee responses"
            caseId={caseId}
            selectable={false}
            columns={[
              { key: 'consultee', label: 'Consultee', width: 300, primary: true },
              { key: 'type', label: 'Consultation type', width: 190, choice: true },
              { key: 'status', label: 'Response status', width: 170, choice: true },
              { key: 'received', label: 'Date responded', width: 170, date: true },
              { key: 'review', label: 'Your position', choice: true },
            ]}
            rows={consulteeReviewRows(caseId, c, consultation)}
            defaultSort={{ key: 'consultee', dir: 'asc' }}
            onOpen={id => navigate(`${taskUrl}/consultees/${encodeURIComponent(id)}`)}
          />
        </Card>

        <Card className={styles.sectionCard}>
          <Text block className={styles.sectionHeading}>Public comments</Text>
          <Body1 block className={styles.intro}>
            Record your position on each comment, or put comments about the same topic under a
            theme. To put several comments under a theme at once, select them and use Choose theme.
            To take comments out of their themes, select them and use Remove themes.
          </Body1>
          <RecordSubgrid
            label="Public comments"
            caseId={caseId}
            columns={[
              { key: 'name', label: 'Name', width: 260, primary: true },
              { key: 'received', label: 'Date received', width: 170, date: true },
              { key: 'theme', label: 'Theme', width: 260, choice: true },
              { key: 'review', label: 'Your position', choice: true },
            ]}
            rows={commentReviewRows(caseId, c, consultation)}
            defaultSort={{ key: 'received', dir: 'asc' }}
            onOpen={id => navigate(`${taskUrl}/comments/${id}`)}
            commands={(selected, clear) => selected.length > 0 && <>
              {/* The OOB Edit command, relabelled in the command designer. */}
              <Button appearance="subtle" icon={<TagRegular />} onClick={() =>
                selected.length === 1 ? navigate(`${taskUrl}/comments/${selected[0]}`) : setEditing({ ids: selected, done: clear })}>
                Choose theme
              </Button>
              {/* A Power Fx command, shown only when a selected comment has a theme. */}
              {selected.some(id => c.consultationReview.comments[id]?.themeIds.length) && (
                <Button appearance="subtle" icon={<TagDismissRegular />}
                  onClick={() => setUntheming({
                    ids: selected.filter(id => c.consultationReview.comments[id]?.themeIds.length), done: clear,
                  })}>
                  Remove themes
                </Button>
              )}
            </>}
          />
        </Card>

        <Card className={styles.sectionCard}>
          <Text block className={styles.sectionHeading}>Public comment themes</Text>
          <Body1 block className={styles.intro}>
            Use a theme for comments about the same topic, such as noise or beach access. You record
            one position on the theme, and it covers every comment under it.
          </Body1>
          <RecordSubgrid
            label="Public comment themes"
            caseId={caseId}
            columns={[
              { key: 'name', label: 'Theme name', width: 360, primary: true },
              { key: 'comments', label: 'Comments', width: 120 },
              { key: 'review', label: 'Your position', choice: true },
            ]}
            rows={themes}
            defaultSort={{ key: 'name', dir: 'asc' }}
            onOpen={id => navigate(`${taskUrl}/themes/${id}`)}
            commands={(selected, clear) => selected.length > 0
              ? <Button appearance="subtle" icon={<DeleteRegular />}
                  onClick={() => setRemoving({ ids: selected, done: clear })}>Remove</Button>
              : <Button appearance="subtle" icon={<AddRegular />}
                  onClick={() => navigate(`${taskUrl}/themes/new`)}>Add theme</Button>}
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

      {editing && <CommentThemeDialog
        count={editing.ids.length}
        themes={c.consultationReview.themes}
        onCancel={() => setEditing(null)}
        // Saving refreshes the grid, which clears the selection, as in D365.
        onSave={themeId => { c.setCommentsTheme(editing.ids, themeId); editing.done(); setEditing(null); }}
      />}
      {untheming && <CaseDialogShell
        title="Remove themes"
        confirmLabel="Remove themes"
        onCancel={() => setUntheming(null)}
        // Like Choose theme, it refreshes the grid, which clears the selection.
        onConfirm={() => { c.clearCommentsThemes(untheming.ids); untheming.done(); setUntheming(null); }}
      >
        Remove the themes from {untheming.ids.length === 1 ? 'this comment' : `${untheming.ids.length} comments`}?
      </CaseDialogShell>}
      {removing && <CaseDialogShell
        title={removing.ids.length === 1 ? 'Remove theme' : 'Remove themes'}
        confirmLabel="Remove"
        onCancel={() => setRemoving(null)}
        onConfirm={() => { c.removeThemes(removing.ids); removing.done(); setRemoving(null); }}
      >
        {removing.ids.length === 1 ? themes.find(t => t.id === removing.ids[0])?.name : `${removing.ids.length} themes`}{' '}
        will be removed. Their comments will stay, without a theme.
      </CaseDialogShell>}
    </div>
  );
}
