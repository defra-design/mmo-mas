// src/components/tasks/TaskTextInput.tsx
// A Single Line of Text column on a task form: Fluent's Input flattened to the
// grey, borderless box the D365 dev environment renders (as TaskTextarea does
// for multi-line text), wrapped in Field for D365's inline required message.
import { makeStyles, shorthands, tokens, Field, Input } from '@fluentui/react-components';
import { DismissCircleRegular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  control: { flexGrow: 1, flexBasis: 0, minWidth: '140px' },
  input: {
    width: '100%',
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusSmall,
    ...shorthands.border('none'),
    '::after': { ...shorthands.border('none') },
    ':hover': { backgroundColor: tokens.colorNeutralBackground3 },
  },
});

interface TaskTextInputProps {
  value: string;
  onChange: (value: string) => void;
  /** D365's inline required message; also puts the field in its error state. */
  error?: string;
}

export default function TaskTextInput({ value, onChange, error }: TaskTextInputProps) {
  const styles = useStyles();
  return (
    <Field
      className={styles.control}
      validationState={error ? 'error' : 'none'}
      validationMessage={error}
      validationMessageIcon={error ? <DismissCircleRegular /> : undefined}
    >
      <Input className={styles.input} appearance="filled-lighter" value={value} onChange={(_, d) => onChange(d.value)} />
    </Field>
  );
}
