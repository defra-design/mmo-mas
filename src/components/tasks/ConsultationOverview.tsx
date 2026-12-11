// The Overview section at the top of Review consultation responses: a native
// two-column D365 form section of read-only case columns. Dates on the left,
// responses on the right, lined up so the consultee closing date sits beside
// the consultee counts and the public comments date beside the comment count.
// Original consultee closing date only shows once the date has been extended
// (shown and hidden by a business rule in D365). It stands in for the overview
// on the Consultation responses tab, which may not stay.
import { Card, Text, makeStyles, tokens } from '@fluentui/react-components';
import TaskRow from './TaskRow';
import TaskValue from './TaskValue';
import { useConsultationFormStyles } from './consultationFormStyles';
import type { CaseTasks } from '../../context/TaskContext';
import { PUBLIC_COMMENT_DAYS, addDays, showDate } from '../../utils/consultationCase';
import type { Consultation } from '../../utils/consultationCase';
import { consultationCounts } from '../../utils/consultationReview';

const useStyles = makeStyles({
  columns: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
    columnGap: tokens.spacingHorizontalXXXL,
    rowGap: tokens.spacingVerticalM,
  },
  column: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalM, minWidth: 0 },
});

type Props = { caseId: string; c: CaseTasks; consultation: Consultation };

export default function ConsultationOverview({ caseId, c, consultation }: Props) {
  const styles = useConsultationFormStyles();
  const own = useStyles();
  const counts = consultationCounts(caseId, c, consultation);
  const extended = consultation.closing !== consultation.originalClosing;

  return (
    <Card className={styles.sectionCard}>
      <Text block className={styles.sectionHeading}>Overview</Text>
      <div className={own.columns}>
        <div className={own.column}>
          <TaskRow label="Consultation started" locked narrow><TaskValue>{showDate(consultation.started)}</TaskValue></TaskRow>
          {extended && <TaskRow label="Original consultee closing date" locked narrow>
            <TaskValue>{showDate(consultation.originalClosing)}</TaskValue>
          </TaskRow>}
          <TaskRow label="Consultee closing date" locked narrow><TaskValue>{showDate(consultation.closing)}</TaskValue></TaskRow>
          <TaskRow label="Public comments close" locked narrow>
            <TaskValue>{showDate(addDays(consultation.started, PUBLIC_COMMENT_DAYS))}</TaskValue>
          </TaskRow>
        </div>
        <div className={own.column}>
          <TaskRow label="Requests for advice" locked narrow><TaskValue>{counts.advice}</TaskValue></TaskRow>
          <TaskRow label="Application notifications" locked narrow><TaskValue>{counts.notifications}</TaskValue></TaskRow>
          <TaskRow label="Public comments" locked narrow><TaskValue>{counts.comments}</TaskValue></TaskRow>
        </div>
      </div>
    </Card>
  );
}
