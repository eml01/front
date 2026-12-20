import { faCalendar } from '@fortawesome/free-regular-svg-icons';
import {
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faMagnifyingGlass,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { tabular } from '../styles/tokens';

/**
 * Primitives visuelles de la section Paie, reprises une a une du design
 * "Preparation de la paie" (Shyfter Design System). Tout ce qui est repete
 * d'un ecran a l'autre vit ici pour que les ecrans restent lisibles.
 */

/* ---------------------------------------------------------------- surfaces */

export const Card = styled.div<{ padded?: boolean }>`
  background: #fff;
  border: 1px solid var(--border-1);
  border-radius: 16px;
  overflow: hidden;
  ${({ padded }) => padded && 'padding: 22px;'}
`;

export const CardHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 22px;
  border-bottom: 1px solid var(--border-1);
`;

export const Overline = styled.div`
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--shy-grey-400);
`;

export const PageHead = styled.div<{ align?: 'end' | 'center' }>`
  display: flex;
  align-items: ${({ align }) => (align === 'center' ? 'center' : 'flex-end')};
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
`;

export const PageTitle = styled.div`
  font-size: 22px;
  font-weight: 600;
`;

export const PageSubtitle = styled.div`
  font-weight: 300;
  font-size: 14px;
  color: var(--fg-2);

  strong {
    font-weight: 600;
    color: var(--fg-1);
  }
`;

export const Muted = styled.span`
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);
`;

export const Divider = styled.div`
  height: 1px;
  background: var(--border-1);
`;

/* ------------------------------------------------------------------- pills */

type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'dark' | 'outline' | 'info' | 'purple';

const TONES: Record<Tone, { bg: string; fg: string; border?: string }> = {
  success: { bg: 'var(--shy-green-light)', fg: 'var(--shy-green-dark)' },
  warning: { bg: 'var(--bg-warning)', fg: 'var(--status-orange)' },
  danger: { bg: 'var(--bg-danger-soft)', fg: 'var(--status-red)' },
  neutral: { bg: 'var(--shy-grey-100)', fg: 'var(--fg-2)' },
  dark: { bg: 'var(--shy-green-dark)', fg: '#fff' },
  outline: { bg: 'transparent', fg: 'var(--fg-2)', border: 'var(--border-2)' },
  info: { bg: '#eaf3fb', fg: 'var(--status-blue)' },
  purple: { bg: '#f1edfc', fg: 'var(--status-purple)' },
};

export const Pill = styled.span<{ tone?: Tone }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  background: ${({ tone = 'neutral' }) => TONES[tone].bg};
  color: ${({ tone = 'neutral' }) => TONES[tone].fg};
  border: 1px solid ${({ tone = 'neutral' }) => TONES[tone].border ?? 'transparent'};
`;

/** Compteur carre en tete de ligne (7 codes, 3 pointages...). */
export const CountBadge = styled.div<{ tone?: Tone }>`
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  ${tabular};
  background: ${({ tone = 'danger' }) => TONES[tone].bg};
  color: ${({ tone = 'danger' }) => TONES[tone].fg};
`;

const AVATAR_PALETTE = [
  'var(--status-pink)',
  'var(--status-blue)',
  'var(--status-orange)',
  'var(--status-purple)',
  'var(--shy-green-dark)',
  'var(--status-grey)',
];

/** Couleur d'avatar stable par collaborateur, sans donnee cote serveur. */
export const avatarColor = (recordId: string | number) => AVATAR_PALETTE[Number(recordId) % AVATAR_PALETTE.length];

export const Avatar = styled.div<{ color?: string; size?: number; src?: string | null }>`
  width: ${({ size = 30 }) => size}px;
  height: ${({ size = 30 }) => size}px;
  flex: none;
  border-radius: 999px;
  /* La photo quand elle existe, les initiales sinon : meme empreinte, meme rond. */
  background: ${({ color, src }) => (src ? `url(${src}) center / cover no-repeat` : color || 'var(--status-grey)')};
  color: ${({ src }) => (src ? 'transparent' : '#fff')};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: ${({ size = 30 }) => (size >= 40 ? 14 : size >= 32 ? 11 : 10)}px;
  font-weight: 600;
`;

/* ----------------------------------------------------------------- buttons */

export const Btn = styled.button<{
  variant?: 'primary' | 'ghost' | 'disabled' | 'dark-ghost' | 'danger';
  big?: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: ${({ big }) => (big ? 44 : 36)}px;
  padding: 0 ${({ big }) => (big ? 22 : 14)}px;
  border-radius: 999px;
  font-size: ${({ big }) => (big ? 13 : 12)}px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s ease;

  ${({ variant = 'ghost' }) => {
    if (variant === 'primary') {
      return `
        background: var(--accent);
        color: var(--shy-grey-900);
        border: 1px solid var(--accent);
        box-shadow: var(--shadow-1);
        &:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
      `;
    }
    if (variant === 'danger') {
      return `
        background: #fff;
        color: var(--status-red);
        border: 1px solid var(--status-red);
        &:hover { background: var(--status-red); color: #fff; }
      `;
    }
    if (variant === 'disabled') {
      return `
        background: var(--shy-grey-150);
        color: var(--shy-grey-400);
        border: 1px solid var(--shy-grey-150);
        cursor: not-allowed;
      `;
    }
    if (variant === 'dark-ghost') {
      return `
        background: transparent;
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.3);
        &:hover { background: rgba(255, 255, 255, 0.1); }
      `;
    }
    return `
      background: #fff;
      color: var(--fg-1);
      border: 1px solid var(--border-2);
      &:hover { background: var(--shy-grey-50); }
    `;
  }}
`;

/** Bouton texte discret (Telecharger, Rejouer, Tout deselectionner...). */
export const LinkBtn = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--shy-green-dark);
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

export const IconBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  background: #fff;
  color: var(--fg-2);
  font-size: 13px;
  cursor: pointer;

  &:hover {
    background: var(--shy-grey-50);
  }
`;

/* ------------------------------------------------------------------ inputs */

const FieldShell = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  height: 40px;
  padding: 0 14px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  background: #fff;
  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
  cursor: pointer;
`;

export const FakeSelect: React.FC<{ children: React.ReactNode; strong?: boolean; className?: string }> = ({
  children,
  strong,
  className,
}) => (
  <FieldShell className={className} style={strong ? { fontWeight: 600, color: 'var(--fg-1)' } : undefined}>
    <span>{children}</span>
    <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 9, color: 'var(--shy-grey-300)' }} />
  </FieldShell>
);

export const FieldLabel = styled.span`
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);
`;

/* ------------------------------------------------- champs de filtre reels  */

const SearchShell = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding: 0 14px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  background: #fff;
  color: var(--shy-grey-300);
  font-size: 13px;

  input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: none;
    font-family: inherit;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-1);

    &::placeholder {
      color: var(--shy-grey-300);
    }
  }
`;

export const SearchField: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}> = ({ value, onChange, placeholder, className }) => (
  <SearchShell className={className}>
    <FontAwesomeIcon icon={faMagnifyingGlass} style={{ fontSize: 12 }} />
    <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
  </SearchShell>
);

const SelectShell = styled.div<{ align?: 'left' | 'right' }>`
  position: relative;
  flex: none;

  .trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    height: 40px;
    padding: 0 14px;
    border: 1px solid var(--border-2);
    border-radius: 12px;
    background: #fff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;
    cursor: pointer;

    &:hover {
      background: var(--shy-grey-50);
    }
  }

  .menu {
    position: absolute;
    top: 44px;
    ${({ align }) => (align === 'right' ? 'right: 0;' : 'left: 0;')}
    min-width: 100%;
    max-height: 320px;
    overflow-y: auto;
    z-index: 20;
    display: flex;
    flex-direction: column;
    padding: 4px;
    border: 1px solid var(--border-1);
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 12px 32px rgba(31, 44, 61, 0.1), 0 4px 8px rgba(31, 44, 61, 0.05);

    button {
      padding: 8px 12px;
      border: none;
      border-radius: 8px;
      background: none;
      font-family: inherit;
      font-size: 13px;
      font-weight: 300;
      color: var(--fg-1);
      text-align: left;
      white-space: nowrap;
      cursor: pointer;

      &:hover {
        background: var(--shy-grey-50);
      }

      &.is-active {
        background: var(--shy-green-light);
        color: var(--shy-green-dark);
        font-weight: 600;
      }
    }

    .menu-actions {
      display: flex;
      gap: 4px;
      padding: 2px 4px 6px;
      margin-bottom: 4px;
      border-bottom: 1px solid var(--border-1);

      button {
        flex: 1;
        padding: 6px 8px;
        font-size: 11px;
        font-weight: 600;
        color: var(--shy-green-dark);
        text-align: center;
      }
    }

    button.option {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .box {
      width: 16px;
      height: 16px;
      flex: none;
      border-radius: 5px;
      border: 1px solid var(--border-2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 8px;
      color: var(--shy-grey-900);

      &.checked {
        background: var(--accent);
        border-color: var(--accent);
      }
    }
  }
`;

/** Select maison : le design a ses propres champs, un Select antd jurerait ici. */
export function SelectField<T extends string>({
  value,
  options,
  onChange,
  className,
  align,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
  /** 'right' garde le menu dans la page quand le champ est colle au bord droit. */
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (shell.current && !shell.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const current = options.find((option) => option.value === value);

  return (
    <SelectShell className={className} ref={shell} align={align}>
      <button type="button" className="trigger" onClick={() => setOpen((previous) => !previous)}>
        <span>{current?.label ?? options[0]?.label}</span>
        <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 9, color: 'var(--shy-grey-300)' }} />
      </button>
      {open && (
        <div className="menu">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={option.value === value ? 'is-active' : ''}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </SelectShell>
  );
}

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const DateField = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  font-size: 13px;
  ${tabular};
`;

export const DateFieldIcon: React.FC = () => (
  <FontAwesomeIcon icon={faCalendar} style={{ color: 'var(--fg-2)', fontSize: 12 }} />
);

/**
 * Select multiple : sert a choisir ce qu'on veut voir (par exemple exclure des
 * categories qui ne partent pas en paie). Le menu reste ouvert pendant qu'on
 * coche, sinon filtrer une dizaine de lignes devient penible.
 */
export function MultiSelectField<T extends string>({
  label,
  options,
  selected,
  onToggle,
  onSelectAll,
  onSelectNone,
  className,
  align,
}: {
  label: string;
  options: { value: T; label: string }[];
  selected: T[];
  onToggle: (value: T) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  className?: string;
  align?: 'left' | 'right';
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (shell.current && !shell.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  return (
    <SelectShell className={className} ref={shell} align={align}>
      <button type="button" className="trigger" onClick={() => setOpen((previous) => !previous)}>
        <span>{label}</span>
        <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 9, color: 'var(--shy-grey-300)' }} />
      </button>
      {open && (
        <div className="menu">
          <div className="menu-actions">
            <button type="button" onClick={onSelectAll}>
              {t('payroll.show-all')}
            </button>
            <button type="button" onClick={onSelectNone}>
              {t('payroll.hide-all')}
            </button>
          </div>
          {options.map((option) => {
            const isSelected = selected.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                className={`option ${isSelected ? 'is-active' : ''}`}
                onClick={() => onToggle(option.value)}
              >
                <span className={`box ${isSelected ? 'checked' : ''}`}>
                  {isSelected && <FontAwesomeIcon icon={faCheck} />}
                </span>
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </SelectShell>
  );
}

/* --------------------------------------------------------- month navigator */

const Stepper = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  height: 40px;
  padding: 0 16px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  background: #fff;
  font-size: 13px;
  font-weight: 600;
  flex: none;
  white-space: nowrap;

  button {
    background: none;
    border: none;
    padding: 0;
    color: var(--shy-grey-300);
    font-size: 10px;
    cursor: pointer;

    &:hover {
      color: var(--fg-1);
    }
  }
`;

interface MonthStepperProps {
  label: string;
  onPrevious?: () => void;
  onNext?: () => void;
}

export const MonthStepper: React.FC<MonthStepperProps> = ({ label, onPrevious, onNext }) => {
  const { t } = useTranslation();

  return (
    <Stepper>
      <button type="button" onClick={onPrevious} aria-label={t('payroll.previous-month')}>
        <FontAwesomeIcon icon={faChevronLeft} />
      </button>
      {label}
      <button type="button" onClick={onNext} aria-label={t('payroll.next-month')}>
        <FontAwesomeIcon icon={faChevronRight} />
      </button>
    </Stepper>
  );
};

/* -------------------------------------------------------------- segmented  */

const SegmentedShell = styled.div`
  display: flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--shy-grey-100);
  flex: none;
`;

const Segment = styled.button<{ active?: boolean; wide?: boolean }>`
  padding: ${({ wide }) => (wide ? '8px 24px' : '7px 18px')};
  border: none;
  border-radius: 999px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  background: ${({ active }) => (active ? '#fff' : 'transparent')};
  box-shadow: ${({ active }) => (active ? 'var(--shadow-1)' : 'none')};
  font-weight: ${({ active }) => (active ? 600 : 300)};
  color: ${({ active }) => (active ? 'var(--fg-1)' : 'var(--fg-2)')};
`;

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  wide?: boolean;
  className?: string;
}

export function Segmented<T extends string>({ value, options, onChange, wide, className }: SegmentedProps<T>) {
  return (
    <SegmentedShell className={className}>
      {options.map((option) => (
        <Segment
          key={option.value}
          type="button"
          wide={wide}
          active={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Segment>
      ))}
    </SegmentedShell>
  );
}

/* ---------------------------------------------------------------- toggles  */

const ToggleShell = styled.button<{ $on?: boolean }>`
  width: 40px;
  height: 22px;
  flex: none;
  padding: 2px;
  border: none;
  border-radius: 999px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: ${({ $on }) => ($on ? 'flex-end' : 'flex-start')};
  background: ${({ $on }) => ($on ? 'var(--accent)' : 'var(--shy-grey-200)')};
  cursor: pointer;

  span {
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: #fff;
    display: block;
  }
`;

export const Toggle: React.FC<{ on: boolean; onClick?: () => void; label?: string }> = ({ on, onClick, label }) => (
  <ToggleShell type="button" $on={on} onClick={onClick} aria-label={label} aria-pressed={on}>
    <span />
  </ToggleShell>
);

export const ToggleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  font-weight: 300;
`;

/* ------------------------------------------------------------------- misc  */

export const Bar = styled.div`
  height: 6px;
  border-radius: 999px;
  background: var(--shy-grey-150);
  overflow: hidden;
`;

export const BarFill = styled.div<{ width: number; color?: string }>`
  width: ${({ width }) => Math.min(100, Math.max(0, width))}%;
  height: 100%;
  background: ${({ color }) => color || 'var(--accent)'};
`;

export const Spinner = styled.div<{ size?: number }>`
  width: ${({ size = 34 }) => size}px;
  height: ${({ size = 34 }) => size}px;
  flex: none;
  border-radius: 999px;
  border: 3px solid var(--shy-grey-150);
  border-top-color: var(--accent);
  border-right-color: var(--accent);
  animation: payroll-spin 0.9s linear infinite;

  @keyframes payroll-spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

/** Encadre d'information / d'avertissement en bas de bloc. */
export const Note = styled.div<{ tone?: 'neutral' | 'danger' }>`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);
  line-height: 1.55;
  background: ${({ tone }) => (tone === 'danger' ? 'var(--bg-danger)' : 'var(--shy-grey-50)')};
  border: 1px solid ${({ tone }) => (tone === 'danger' ? 'var(--border-danger)' : 'transparent')};

  strong {
    font-weight: 600;
    color: var(--fg-1);
  }
`;

/** Bandeau de metriques figees (4 colonnes separees par 1px). */
export const MetricStrip = styled.div<{ columns?: number }>`
  display: grid;
  grid-template-columns: repeat(${({ columns = 4 }) => columns}, 1fr);
  gap: 1px;
  background: var(--border-1);
  border: 1px solid var(--border-1);
  border-radius: 16px;
  overflow: hidden;
`;

export const MetricCell = styled.div`
  background: #fff;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 5px;

  .label {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .value {
    font-size: 20px;
    font-weight: 600;
    ${tabular};
  }
`;

export const Stack = styled.div<{ gap?: number }>`
  display: flex;
  flex-direction: column;
  gap: ${({ gap = 20 }) => gap}px;
  min-width: 0;
`;

export const Inline = styled.div<{ gap?: number }>`
  display: flex;
  align-items: center;
  gap: ${({ gap = 12 }) => gap}px;
`;

export const Columns = styled.div<{ template?: string }>`
  display: grid;
  grid-template-columns: ${({ template = '1.55fr 1fr' }) => template};
  gap: 20px;
  align-items: start;

  @media screen and (max-width: 1280px) {
    grid-template-columns: 1fr;
  }
`;

/** Ligne de tableau en grid : partagee par l'entete et les lignes. */
export const GridRow = styled.div<{
  template: string;
  head?: boolean;
  tone?: 'danger' | 'warning' | 'success' | 'muted' | 'validated';
}>`
  display: grid;
  grid-template-columns: ${({ template }) => template};
  align-items: center;
  gap: 12px;
  padding: ${({ head }) => (head ? '11px 22px' : '12px 22px')};
  border-bottom: 1px solid ${({ head }) => (head ? 'var(--border-1)' : 'var(--shy-grey-150)')};
  ${tabular};

  ${({ head }) =>
    head
      ? `
        background: var(--shy-grey-50);
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--shy-grey-400);
      `
      : `
        font-size: 13px;
        font-weight: 300;
      `}

  background: ${({ tone, head }) => {
    if (head) return 'var(--shy-grey-50)';
    if (tone === 'danger') return 'var(--bg-danger)';
    if (tone === 'warning') return 'var(--bg-warning-soft)';
    if (tone === 'success') return 'var(--shy-green-light-2)';
    if (tone === 'validated') return 'var(--bg-validated)';
    if (tone === 'muted') return 'var(--shy-grey-50)';
    return '#fff';
  }};

  .right {
    text-align: right;
  }

  .dim {
    color: var(--fg-3);
  }

  &:last-child {
    border-bottom: none;
  }
`;

/** Case a cocher du design (pas d'antd ici : le rendu doit rester identique). */
const CheckShell = styled.button<{ checked?: boolean }>`
  width: 18px;
  height: 18px;
  flex: none;
  padding: 0;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  cursor: pointer;
  background: ${({ checked }) => (checked ? 'var(--accent)' : '#fff')};
  border: 1px solid ${({ checked }) => (checked ? 'var(--accent)' : 'var(--border-2)')};
  color: var(--shy-grey-900);
`;

export const Check: React.FC<{ checked?: boolean; onClick?: () => void; label?: string }> = ({
  checked,
  onClick,
  label,
}) => (
  <CheckShell type="button" checked={checked} onClick={onClick} aria-label={label} aria-pressed={checked}>
    {checked && <FontAwesomeIcon icon={faCheck} />}
  </CheckShell>
);
