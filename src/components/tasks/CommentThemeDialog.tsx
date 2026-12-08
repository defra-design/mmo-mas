// D365's out-of-the-box bulk edit dialog ("Edit N records"), opened by Edit with
// several public comments selected. It shows the comment form's editable
// lookup, Choose a theme, and writes only the fields filled in: here, the theme.
import { useState } from 'react';
import { Body1, Field, makeStyles, tokens } from '@fluentui/react-components';
import { TagRegular } from '@fluentui/react-icons';
import CaseDialogShell from '../CaseDialogShell';
import RecordLookup from './RecordLookup';
import type { ConsultationTheme } from '../../context/TaskContext';

const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalL },
});

type Props = {
  count: number;
  themes: ConsultationTheme[];
  onCancel: () => void;
  onSave: (themeId: string) => void;
};

export default function CommentThemeDialog({ count, themes, onCancel, onSave }: Props) {
  const styles = useStyles();
  const [themeId, setThemeId] = useState('');
  return (
    <CaseDialogShell
      title={`Edit ${count} records`}
      confirmLabel="Save changes"
      onCancel={onCancel}
      onConfirm={() => (themeId ? onSave(themeId) : onCancel())}
    >
      <div className={styles.body}>
        <Body1>This replaces any themes already on the selected comments.</Body1>
        <Field label="Choose a theme, if one applies">
          <RecordLookup
            value={themes.find(t => t.id === themeId)?.name ?? ''}
            options={themes.map(t => t.name)}
            singular="Public comment theme"
            plural="Public comment themes"
            icon={<TagRegular />}
            onSelect={name => setThemeId(themes.find(t => t.name === name)?.id ?? '')}
          />
        </Field>
      </div>
    </CaseDialogShell>
  );
}
