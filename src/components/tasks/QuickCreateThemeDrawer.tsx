// D365's out-of-the-box Quick create form for a Public comment theme, opened
// from "+ New Public comment theme" in the theme lookup on a public comment. It
// slides in from the right over the comment, which stays open behind it. Save
// and close creates the theme and fills it into the lookup. Quick create has no
// help text: D365 only shows a field's description as a tooltip on its label.
import { useState } from 'react';
import {
  Button, DrawerBody, DrawerFooter, DrawerHeader, DrawerHeaderTitle, Field, Input,
  makeStyles, OverlayDrawer, Textarea, tokens,
} from '@fluentui/react-components';
import { DismissCircleRegular, DismissRegular } from '@fluentui/react-icons';
import type { ConsultationTheme } from '../../context/TaskContext';
import { requiredMessage } from '../../utils/validationMessages';

const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalL },
  footer: { display: 'flex', gap: tokens.spacingHorizontalS },
});

const NAME_FIELD = 'Theme name';
const POSITION_FIELD = 'What is your position on the comments in this theme';

type Props = {
  onCancel: () => void;
  onSave: (theme: ConsultationTheme) => void;
};

export default function QuickCreateThemeDrawer({ onCancel, onSave }: Props) {
  const styles = useStyles();
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const save = () => {
    const missing = [!name.trim() && NAME_FIELD, !position.trim() && POSITION_FIELD]
      .filter((f): f is string => Boolean(f));
    if (missing.length) return setErrors(missing);
    onSave({ id: crypto.randomUUID(), name: name.trim(), position });
  };
  const fieldError = (field: string) => (errors.includes(field) ? {
    validationState: 'error' as const,
    validationMessage: requiredMessage(field),
    validationMessageIcon: <DismissCircleRegular />,
  } : {});
  const clear = (field: string) => setErrors(previous => previous.filter(e => e !== field));

  return (
    <OverlayDrawer open position="end" size="medium" onOpenChange={(_, d) => !d.open && onCancel()}>
      <DrawerHeader>
        <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onCancel} />}>
          Quick create: Public comment theme
        </DrawerHeaderTitle>
      </DrawerHeader>
      <DrawerBody className={styles.body}>
        <Field label={NAME_FIELD} required {...fieldError(NAME_FIELD)}>
          <Input appearance="filled-darker" value={name} onChange={(_, d) => { setName(d.value); clear(NAME_FIELD); }} />
        </Field>
        <Field label={`${POSITION_FIELD}?`} required {...fieldError(POSITION_FIELD)}>
          <Textarea appearance="filled-darker" rows={6} resize="vertical" value={position}
            onChange={(_, d) => { setPosition(d.value); clear(POSITION_FIELD); }} />
        </Field>
      </DrawerBody>
      <DrawerFooter className={styles.footer}>
        <Button appearance="primary" onClick={save}>Save and close</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </DrawerFooter>
    </OverlayDrawer>
  );
}
