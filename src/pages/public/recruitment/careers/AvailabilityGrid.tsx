import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MOMENTS = ['morning', 'afternoon', 'evening'];
const ALL_SLOTS = DAYS.flatMap((day) => MOMENTS.map((moment) => `${day}_${moment}`));

type Props = {
  value?: string[];
  onChange?: (value: string[]) => void;
  className?: string;
};

// antd Form custom control: weekday x part-of-day grid producing slot strings
// like "monday_evening", matching the backend AvailabilitySlot enum. The hours
// behind each row are spelled out, since "evening" starts later in a bar than
// in an office.
const AvailabilityGrid: React.FC<Props> = ({ value = [], onChange, className }) => {
  const { t } = useTranslation('recruitment');

  const toggle = (slot: string) => {
    onChange?.(value.includes(slot) ? value.filter((s) => s !== slot) : [...value, slot]);
  };

  // "I can work whenever" is a common enough answer that ticking 21 cells for
  // it is a chore; the corner of the grid takes the whole week in one tap,
  // and clears it the same way.
  const allSelected = ALL_SLOTS.every((slot) => value.includes(slot));
  const toggleAll = () => onChange?.(allSelected ? [] : ALL_SLOTS);

  return (
    <div className={className}>
      <div className="grid-row header">
        <button
          type="button"
          className={`select-all${allSelected ? ' active' : ''}`}
          aria-pressed={allSelected}
          onClick={toggleAll}
        >
          {t('PUBLIC.AVAILABILITY_ALL')}
        </button>
        {DAYS.map((d) => (
          <span className="day-label" key={d}>
            {t(`PUBLIC.DAYS.${d.toUpperCase()}`)}
          </span>
        ))}
      </div>
      {MOMENTS.map((moment) => {
        const label = t(`PUBLIC.MOMENTS.${moment.toUpperCase()}`);
        const hours = t(`PUBLIC.MOMENT_HOURS.${moment.toUpperCase()}`);
        return (
          <div className="grid-row" key={moment}>
            <span className="row-label" title={`${label} · ${hours}`}>
              {label}
              <span className="row-hours">{hours}</span>
            </span>
            {DAYS.map((day) => {
              const slot = `${day}_${moment}`;
              const active = value.includes(slot);
              return (
                <span
                  key={slot}
                  className={`cell${active ? ' active' : ''}`}
                  role="checkbox"
                  aria-checked={active}
                  aria-label={`${t(`PUBLIC.DAYS.${day.toUpperCase()}`)} ${label} ${hours}`}
                  title={`${label} · ${hours}`}
                  tabIndex={0}
                  onClick={() => toggle(slot)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggle(slot);
                    }
                  }}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

const AvailabilityGridStyled = styled(AvailabilityGrid)`
  .grid-row {
    display: grid;
    grid-template-columns: clamp(56px, 16vw, 96px) repeat(7, 1fr);
    gap: clamp(3px, 0.8vw, 6px);
    margin-top: 6px;

    &.header {
      margin-top: 0;
    }
  }

  .select-all {
    justify-self: start;
    align-self: center;
    padding: 0;
    border: none;
    background: none;
    font-size: 12px;
    font-weight: 600;
    color: #98a2b3;
    cursor: pointer;

    &:hover,
    &.active {
      color: var(--brand, #005961);
    }
  }

  .day-label {
    font-size: 12px;
    font-weight: 600;
    color: #98a2b3;
    text-align: center;
  }

  .row-label {
    font-size: 12px;
    font-weight: 600;
    color: #51657a;
    display: flex;
    flex-direction: column;
    justify-content: center;
    line-height: 1.15;
  }

  .row-hours {
    font-weight: 500;
    font-size: 10.5px;
    color: #98a2b3;
  }

  .cell {
    height: 38px;
    border-radius: 10px;
    background: #f6f8fa;
    border: 1px solid #e2e7ee;
    cursor: pointer;

    &.active {
      background: var(--brand, #005961);
      border-color: var(--brand, #005961);
    }
  }
`;

export default AvailabilityGridStyled;
