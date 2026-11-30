// src/components/RecordSubgrid.tsx
// A D365 read-only subgrid of related records, configured by its columns: the
// select column, sort and filter header menus (kept per case for the browser
// session), the primary column's link and double-click to open a row's record,
// the empty state and the Rows / Selected footer. The subgrid's own command bar
// is passed in, as each table's commands differ. Date columns hold ISO dates
// and show D365's DD/MM/YYYY.
import { useEffect, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import {
  makeStyles, mergeClasses, Table, TableBody, TableCell, TableHeader,
  TableHeaderCell, TableRow, Text, tokens,
} from '@fluentui/react-components';
import { TableFilled } from '@fluentui/react-icons';
import GridColumnMenu from './GridColumnMenu';
import type { ColumnFilter } from './GridColumnMenu';
import TruncatedCell from './TruncatedCell';
import GridCheckbox from './GridCheckbox';
import { useSubgridStyles } from './subgridStyles';
import { showDate } from '../utils/consultationCase';

export type SubgridRow = { id: string } & Record<string, string>;
export type SubgridColumn = {
  key: string;
  label: string;
  /** No width: the column takes the spare space. */
  width?: number;
  /** A choice column: filter by picking values rather than Contains. */
  choice?: boolean;
  date?: boolean;
  /** The primary column: its value is the link that opens the record. */
  primary?: boolean;
};
type View = { sort: { key: string; dir: 'asc' | 'desc' }; filters: Record<string, ColumnFilter | undefined> };

const useStyles = makeStyles({
  commands: { display: 'flex', justifyContent: 'flex-end', gap: tokens.spacingHorizontalXS, minHeight: '32px' },
  grid: { overflowX: 'auto' },
  table: { tableLayout: 'fixed', width: '100%' },
  row: { height: '42px' },
  link: { textDecorationLine: 'underline !important' },
  filtered: { outline: '1px solid #0078d4', outlineOffset: '-1px', borderRadius: tokens.borderRadiusMedium },
  empty: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tokens.spacingVerticalS,
    paddingTop: tokens.spacingVerticalL, paddingBottom: tokens.spacingVerticalL, color: '#323130',
  },
  emptyIcon: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', width: '112px', height: '112px',
    borderRadius: '50%', backgroundColor: '#c8c6c4', color: '#ffffff', fontSize: '80px',
  },
  footer: { display: 'flex', gap: tokens.spacingHorizontalL, paddingTop: tokens.spacingVerticalM, color: '#605e5c' },
});

type Props = {
  /** Accessible name, and the sessionStorage key for its view. */
  label: string;
  caseId: string;
  columns: SubgridColumn[];
  rows: SubgridRow[];
  defaultSort: View['sort'];
  onOpen: (id: string) => void;
  /** The subgrid command bar, given the selected row ids and a way to clear them. */
  commands?: (selected: string[], clear: () => void) => ReactNode;
  /** Off for a subgrid with no commands, which gets no select column. */
  selectable?: boolean;
};

export default function RecordSubgrid({ label, caseId, columns, rows, defaultSort, onOpen, commands, selectable = true }: Props) {
  const styles = useStyles();
  const grid = useSubgridStyles();
  const storageKey = `mas-grid-view:${label.toLowerCase().replace(/\W+/g, '-')}:${caseId}`;
  const [view, setView] = useState<View>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : { sort: defaultSort, filters: {} };
    } catch {
      return { sort: defaultSort, filters: {} };
    }
  });
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(view));
    } catch {
      /* ignore storage errors */
    }
  }, [storageKey, view]);

  const shownValue = (row: SubgridRow, column: SubgridColumn) =>
    column.date && row[column.key] ? showDate(row[column.key]) : row[column.key] || '---';
  const { sort, filters } = view;
  const shown = rows
    .filter(row => columns.every(column => {
      const filter = filters[column.key];
      if (!filter) return true;
      const value = shownValue(row, column);
      return Array.isArray(filter) ? filter.includes(value) : value.toLowerCase().includes(filter.toLowerCase());
    }))
    .sort((a, b) => {
      const compare = (a[sort.key] ?? '').localeCompare(b[sort.key] ?? '', undefined, { numeric: true });
      return sort.dir === 'asc' ? compare : -compare;
    });
  const live = selected.filter(id => rows.some(row => row.id === id));
  const allSelected = shown.length > 0 && shown.every(row => live.includes(row.id));
  const toggle = (id: string, on: boolean) =>
    setSelected(previous => (on ? [...previous, id] : previous.filter(value => value !== id)));
  const onControl = (event: MouseEvent) => Boolean((event.target as HTMLElement).closest('button, input, a'));
  const minWidth = (selectable ? 44 : 0) + columns.reduce((sum, column) => sum + (column.width ?? 200), 0);

  return <>
    {commands && <div className={styles.commands}>{commands(live, () => setSelected([]))}</div>}
    <div className={styles.grid}>
      <Table className={styles.table} style={{ minWidth }} aria-label={label}>
        <colgroup>
          {selectable && <col style={{ width: '44px' }} />}
          {columns.map(({ key, width }) => <col key={key} style={width ? { width: `${width}px` } : undefined} />)}
        </colgroup>
        <TableHeader><TableRow>
          {selectable && <TableHeaderCell>
            <GridCheckbox aria-label="Select all" disabled={shown.length === 0}
              checked={allSelected ? true : live.length > 0 ? 'mixed' : false}
              onChange={() => setSelected(allSelected ? [] : shown.map(row => row.id))} />
          </TableHeaderCell>}
          {columns.map(column =>
            <TableHeaderCell key={column.key} className={mergeClasses(grid.headerCell, filters[column.key] && styles.filtered)}>
              <GridColumnMenu
                label={column.label}
                sort={sort.key === column.key ? sort.dir : undefined}
                sortLabels={column.date ? ['Older to Newer', 'Newer to Older'] : undefined}
                onSort={dir => setView({ ...view, sort: { key: column.key, dir } })}
                filter={filters[column.key]}
                options={column.choice ? Array.from(new Set(rows.map(row => shownValue(row, column)))).sort() : undefined}
                onFilter={filter => setView({ ...view, filters: { ...filters, [column.key]: filter } })}
              />
            </TableHeaderCell>,
          )}
        </TableRow></TableHeader>
        <TableBody>
          {shown.length === 0 && <TableRow><TableCell colSpan={columns.length + (selectable ? 1 : 0)}>
            <div className={styles.empty}>
              <span className={styles.emptyIcon}><TableFilled aria-hidden /></span>
              <Text>We didn't find anything to show here</Text>
            </div>
          </TableCell></TableRow>}
          {shown.map(row => {
            const isSelected = live.includes(row.id);
            return <TableRow
              key={row.id}
              className={mergeClasses(grid.row, styles.row, isSelected && grid.selectedRow)}
              onClick={event => { if (selectable && !onControl(event)) setSelected([row.id]); }}
              onDoubleClick={event => { if (!onControl(event)) onOpen(row.id); }}
            >
              {selectable && <TableCell>
                <GridCheckbox aria-label={`Select ${row[columns[0].key]}`} checked={isSelected}
                  onChange={(_, data) => toggle(row.id, Boolean(data.checked))} />
              </TableCell>}
              {columns.map(column =>
                <TableCell key={column.key} tabIndex={0}
                  className={mergeClasses(grid.cell, isSelected && grid.selectedCell)}>
                  <TruncatedCell
                    value={shownValue(row, column)}
                    className={column.primary ? styles.link : undefined}
                    onClick={column.primary ? () => onOpen(row.id) : undefined}
                  />
                </TableCell>)}
            </TableRow>;
          })}
        </TableBody>
      </Table>
    </div>
    <div className={styles.footer}>
      <Text>Rows: {shown.length}</Text>
      {live.length > 0 && <Text>Selected: {live.length}</Text>}
    </div>
  </>;
}
