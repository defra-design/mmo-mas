// src/components/tasks/ConsultationPeriodSection.tsx
// "Consultation period" section on the Prepare for consultation task. In D365
// this is an OOB Choice column (14, 21 or 28 days) on the form, set once for
// every consultee on the case rather than per consultee. Summarise consultation
// reuses it for the applicant's response period, with its own heading, label
// and options, and the closing date that follows as `children`.
import type { ReactNode } from 'react';
import {
  makeStyles,
  mergeClasses,
  shorthands,
  tokens,
  Card,
  Text,
  Body1,
  Field,
} from '@fluentui/react-components';
import { DismissCircleRegular } from '@fluentui/react-icons';
import TaskRow from './TaskRow';
import OutcomeDropdown from './OutcomeDropdown';

const CONSULTATION_PERIODS = ['14 days', '21 days', '28 days'];
// The field's display name, so it also names the field in required-field errors.
// It carries the explanation itself: help text under a field would need injected
// HTML in D365, which isn't OOB.
export const CONSULTATION_PERIOD_LABEL = 'Days to respond for all consultees';

const useStyles = makeStyles({
  sectionCard: {
    ...shorthands.padding(tokens.spacingVerticalXL, tokens.spacingHorizontalXL),
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  sectionHeading: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  control: { flexGrow: 1, flexBasis: 0, minWidth: '140px' },
  // Read-only, a choice is just its value on the same grey background.
  value: {
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusSmall,
    ...shorthands.padding(tokens.spacingVerticalSNudge, tokens.spacingHorizontalM),
  },
});

type Props = {
  heading?: string;
  label?: string;
  options?: string[];
  value: string;
  locked: boolean;
  /** Business-required once the task is ticked complete (a business rule in D365). */
  required: boolean;
  /** Inline required-field message, shown after a failed save. */
  error?: string;
  onSelect: (value: string) => void;
  children?: ReactNode;
};

export default function ConsultationPeriodSection({
  heading = 'Consultation period',
  label = CONSULTATION_PERIOD_LABEL,
  options = CONSULTATION_PERIODS,
  value, locked, required, error, onSelect, children,
}: Props) {
  const styles = useStyles();
  return (
    <Card className={styles.sectionCard}>
      <Text block className={styles.sectionHeading}>{heading}</Text>
      <TaskRow label={label} required={required} locked={locked}>
        {locked ? (
          <Body1 className={mergeClasses(styles.control, styles.value)}>{value || '---'}</Body1>
        ) : (
          <Field
            className={styles.control}
            validationState={error ? 'error' : 'none'}
            validationMessage={error}
            validationMessageIcon={<DismissCircleRegular />}
          >
            <OutcomeDropdown value={value} options={options} onSelect={onSelect} />
          </Field>
        )}
      </TaskRow>
      {children}
    </Card>
  );
}
