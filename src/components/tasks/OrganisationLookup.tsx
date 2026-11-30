// src/components/tasks/OrganisationLookup.tsx
// The OOB D365 Lookup to Organisation (Account). No "New" command: the
// lookup's quick create is turned off, because organisations sign up
// themselves rather than being added by a caseworker.
import { BuildingRegular } from '@fluentui/react-icons';
import RecordLookup from './RecordLookup';
// Seed Organisation (Account) records a real lookup view would return.
import organisationOptions from '../../mock-data/organisations.json';

type Props = {
  value: string;
  onSelect: (value: string) => void;
  recent: string[];
  onOpen?: (value: string) => void;
};

export default function OrganisationLookup(props: Props) {
  return (
    <RecordLookup {...props} options={organisationOptions} singular="Organisation" plural="Organisations"
      icon={<BuildingRegular />} />
  );
}
