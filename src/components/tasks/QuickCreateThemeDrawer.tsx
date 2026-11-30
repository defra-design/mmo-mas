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

type Props = {
  onCancel: () => void;
  onSave: (theme: ConsultationTheme) => void;
};

export default function QuickCreateThemeDrawer({ onCancel, onSave }: Props) {
  const styles = useStyles();
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [error, setError] = useState(false);
  const save = () => {
    if (!name.trim()) return setError(true);
    onSave({ id: crypto.randomUUID(), name: name.trim(), position });
  };

  return (
    <OverlayDrawer open position="end" size="medium" onOpenChange={(_, d) => !d.open && onCancel()}>
      <DrawerHeader>
        <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onCancel} />}>
          Quick create: Public comment theme
        </DrawerHeaderTitle>
      </DrawerHeader>
      <DrawerBody className={styles.body}>
        <Field
          label="Theme name"
          required
          validationState={error ? 'error' : 'none'}
          validationMessage={error ? requiredMessage('Theme name') : undefined}
          validationMessageIcon={error ? <DismissCircleRegular /> : undefined}
        >
          <Input appearance="filled-darker" value={name} onChange={(_, d) => { setName(d.value); setError(false); }} />
        </Field>
        <Field label="What is your position on the comments in this theme?">
          <Textarea appearance="filled-darker" rows={6} resize="vertical" value={position}
            onChange={(_, d) => setPosition(d.value)} />
        </Field>
      </DrawerBody>
      <DrawerFooter className={styles.footer}>
        <Button appearance="primary" onClick={save}>Save and close</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </DrawerFooter>
    </OverlayDrawer>
  );
}
