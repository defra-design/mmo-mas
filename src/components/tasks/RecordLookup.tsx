// src/components/tasks/RecordLookup.tsx
// Simulates the OOB D365 Lookup control, for any table: Organisation (Account)
// through OrganisationLookup, and Public comment theme on a public comment.
// Built from Fluent Input + a results flyout — NOT a Combobox, and NOT a PCF.
// In the real build this is the native model-driven Lookup; no custom control needed.
//
// The results flyout is portalled to document.body with fixed positioning so it
// isn't clipped by parent overflow. Colours are hardcoded (not Fluent tokens)
// because body sits outside FluentProvider — tokens would fall through to the
// Vite :root light-on-dark defaults and make the list unreadable.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { createPortal } from 'react-dom';
import {
  makeStyles,
  shorthands,
  tokens,
  Button,
  mergeClasses,
} from '@fluentui/react-components';
import { SearchRegular, DismissFilled, AddRegular } from '@fluentui/react-icons';

// D365 colour tokens (same as CLAUDE.md) — used on the portalled flyout only.
const D365 = {
  text: '#323130',
  textSecondary: '#605e5c',
  brand: '#0078d4',
  border: '#e1dfdd',
  hover: '#edebe9',
  white: '#ffffff',
};

type FlyoutPos = { top: number; left: number; width: number };

const useStyles = makeStyles({
  root: {
    position: 'relative',
    width: '100%',
    minWidth: 0,
  },
  field: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    minHeight: '32px',
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusSmall,
    ...shorthands.padding('0', tokens.spacingHorizontalS),
    ...shorthands.borderBottom('2px', 'solid', 'transparent'),
    boxSizing: 'border-box',
  },
  fieldOpen: {
    backgroundColor: tokens.colorNeutralBackground1,
    ...shorthands.borderBottom('2px', 'solid', '#0078d4'),
  },
  // Selected-value chip: faint blue highlight hugging just the content (no border,
  // no white box), matching the D365 lookup. Shrinks so the magnifier stays pinned
  // right; the name truncates rather than pushing it off.
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXXS,
    minWidth: 0,
    ...shorthands.padding('2px', tokens.spacingHorizontalXS),
    backgroundColor: tokens.colorBrandBackground2,
    borderRadius: tokens.borderRadiusSmall,
  },
  pillLink: {
    color: '#0078d4',
    fontSize: tokens.fontSizeBase300,
    minWidth: 0,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    textDecoration: 'underline',
  },
  clearBtn: {
    minWidth: '16px',
    width: '16px',
    height: '16px',
    ...shorthands.padding(0),
    color: '#0078d4',
  },
  input: {
    flexGrow: 1,
    minWidth: 0,
    height: '28px',
    ...shorthands.border('none'),
    backgroundColor: 'transparent',
    outline: 'none',
    fontSize: tokens.fontSizeBase300,
    fontFamily: 'inherit',
    color: tokens.colorNeutralForeground1,
    '::placeholder': { color: tokens.colorNeutralForeground3 },
  },
  searchBtn: {
    minWidth: '28px',
    width: '28px',
    height: '28px',
    // Pinned to the far right of the field in every state (D365 keeps it there
    // even once a value is chosen, rather than letting it sit beside the name).
    marginLeft: 'auto',
    color: tokens.colorNeutralForeground3,
    flexShrink: 0,
  },
});

export interface RecordLookupProps {
  value: string;
  onSelect: (value: string) => void;
  /** The records the lookup's view returns, by primary name. */
  options: string[];
  /** The table's display names, e.g. Organisation / Organisations. */
  singular: string;
  plural: string;
  /** The table's icon, shown beside each record. */
  icon: ReactElement;
  // The caseworker's recently picked organisations, most-recent-first. Shown at
  // rest before any search — empty until they've selected some. Owned by the
  // parent (TaskContext) so the list is shared and persists like a real
  // "Recent records" lookup; this control just displays what it's given.
  // Without it, the lookup lists every record at rest (a small table).
  recent?: string[];
  // Opens the chosen organisation's record from the selected-value link, as the
  // D365 lookup does. Without it the link does nothing.
  onOpen?: (value: string) => void;
  // The flyout's "+ New" command, which opens the table's Quick create form.
  // Without it the command is hidden (quick create turned off).
  onNew?: () => void;
}

export default function RecordLookup({
  value, onSelect, options, singular, plural, icon, recent, onOpen, onNew,
}: RecordLookupProps) {
  const styles = useStyles();
  const rootRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [pos, setPos] = useState<FlyoutPos | null>(null);
  // Empty lookup reads "---" at rest; "Look for Organisations" only on hover or
  // while open — same placeholder swap OutcomeDropdown uses for "--Select--".
  const placeholder = hover || open ? `Search for ${plural.toLowerCase()}` : '---';

  const updatePos = () => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      top: rect.bottom + 2,
      left: rect.left,
      width: Math.max(rect.width, 340),
    });
  };

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    updatePos();
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setShowAll(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onMove = () => updatePos();
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || flyoutRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const trimmed = query.trim();
  const filtered = options.filter(org =>
    org.toLowerCase().includes(trimmed.toLowerCase()),
  );
  // At rest we show the caseworker's recent picks; typing a search or hitting
  // "All records" switches to the full 117-strong organisation list.
  const browsingAll = showAll || Boolean(trimmed) || !recent;
  const results = browsingAll ? filtered : recent ?? [];
  // No recent history yet (fresh prototype) → prompt to search rather than a
  // "no records" error, since an empty recent list isn't a failed lookup.
  const emptyRecent = !browsingAll && recent.length === 0;

  const pick = (org: string) => {
    onSelect(org);
    setOpen(false);
    setQuery('');
  };

  const clear = () => {
    onSelect('');
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  // Inline styles on the portalled flyout so Vite's :root / button defaults
  // (white text, dark buttons) cannot wash out the D365 lookup look.
  const flyout =
    open &&
    pos &&
    createPortal(
      <div
        ref={flyoutRef}
        role="listbox"
        aria-label={plural}
        style={{
          position: 'fixed',
          top: pos.top,
          left: pos.left,
          width: pos.width,
          // Above Fluent portals (Dialog / Drawer layer at 1000000), so the
          // results still show when the lookup sits in the bulk edit panel.
          zIndex: 1000001,
          minWidth: 340,
          maxHeight: 320,
          overflowY: 'auto',
          backgroundColor: D365.white,
          border: `1px solid ${D365.border}`,
          borderRadius: 4,
          boxShadow: '0 6.4px 14.4px rgba(0,0,0,0.13), 0 1.2px 3.6px rgba(0,0,0,0.11)',
          padding: '4px 0',
          color: D365.text,
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: 14,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            // All records sits straight after the label, as in D365.
            gap: 8,
            padding: '6px 12px',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, color: D365.textSecondary }}>
            {browsingAll ? plural : `Recent ${plural.toLowerCase()}`}
          </span>
          {recent && <button
            type="button"
            onClick={() => setShowAll(true)}
            style={{
              height: 24,
              padding: '0 8px',
              fontSize: 12,
              fontFamily: 'inherit',
              color: D365.text,
              backgroundColor: D365.white,
              border: `1px solid ${D365.border}`,
              borderRadius: 2,
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            All records
          </button>}
        </div>
        {results.length === 0 ? (
          <div style={{ padding: '12px', color: D365.textSecondary }}>
            {emptyRecent
              ? `No recent ${plural.toLowerCase()} — search or select All records.`
              : 'No records found.'}
          </div>
        ) : (
          results.map(org => (
            <button
              key={org}
              type="button"
              role="option"
              onClick={() => pick(org)}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = D365.hover;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '8px 12px',
                border: 'none',
                borderRadius: 0,
                backgroundColor: 'transparent',
                textAlign: 'left',
                cursor: 'pointer',
                fontSize: 14,
                fontFamily: 'inherit',
                fontWeight: 400,
                color: D365.text,
              }}
            >
              <span style={{ color: D365.textSecondary, fontSize: 16, flexShrink: 0, display: 'flex' }}>{icon}</span>
              {org}
            </button>
          ))
        )}
        {onNew && (
          <div style={{ borderTop: `1px solid ${D365.border}`, marginTop: 4, paddingTop: 4 }}>
            <button
              type="button"
              onClick={() => { setOpen(false); onNew(); }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = D365.hover; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px',
                border: 'none', borderRadius: 0, backgroundColor: 'transparent', textAlign: 'left',
                cursor: 'pointer', fontSize: 14, fontFamily: 'inherit', fontWeight: 400, color: D365.brand,
              }}
            >
              <AddRegular style={{ fontSize: 16, flexShrink: 0 }} />
              New {singular}
            </button>
          </div>
        )}
      </div>,
      document.body,
    );

  return (
    <div className={styles.root} ref={rootRef}>
      <div
        className={mergeClasses(styles.field, open && styles.fieldOpen)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={() => {
          if (!open) {
            setOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }
        }}
      >
        {value && !open && (
          <span className={styles.pill}>
            <span style={{ color: D365.textSecondary, fontSize: 16, display: 'flex' }}>{icon}</span>
            <a
              className={styles.pillLink}
              href="#"
              onClick={e => {
                e.preventDefault();
                if (!onOpen) return;
                e.stopPropagation();
                onOpen(value);
              }}
              title={value}
            >
              {value}
            </a>
            <Button
              className={styles.clearBtn}
              appearance="transparent"
              icon={<DismissFilled style={{ fontSize: 13 }} />}
              aria-label={`Remove ${singular}`}
              onClick={e => {
                e.stopPropagation();
                clear();
              }}
            />
          </span>
        )}
        {(open || !value) && (
          <input
            ref={inputRef}
            className={styles.input}
            placeholder={placeholder}
            value={query}
            aria-label={`Look for ${plural}`}
            onFocus={() => setOpen(true)}
            onChange={e => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onClick={e => e.stopPropagation()}
            onKeyDown={e => {
              // Escape closes only the results, not a panel or dialog around the lookup.
              if (e.key === 'Escape' && open) {
                e.stopPropagation();
                setOpen(false);
              }
              if (e.key === 'Enter' && results[0]) {
                e.preventDefault();
                pick(results[0]);
              }
            }}
          />
        )}
        <Button
          className={styles.searchBtn}
          appearance="transparent"
          // Flipped horizontally so the handle faces the D365 way (lens on the right).
          icon={<SearchRegular style={{ transform: 'scaleX(-1)' }} />}
          aria-label={`Search ${plural}`}
          onClick={e => {
            e.stopPropagation();
            setOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
        />
      </div>
      {flyout}
    </div>
  );
}
