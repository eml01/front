import colors from '@/styles/colors';
import React, { Dispatch } from 'react';
import styled from 'styled-components';
import { IShift } from '@/types/shift.model';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { InitialStateType } from '../../redux/store';
import moment from 'moment';
import 'moment-timezone';
import { useAppState } from '@/hooks/use-app-state';
import { ActionType } from '@/pages/app/hours/manage/redux/actions';

moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  shift: IShift;
}

const Unaivailability: React.FC<Props> = ({ className, shift }) => {
  const { activeSection, activeDepartment } = useAppState();
  const { selected_shifts_on_shift_key } = useSelector(
    ({ selected_shifts_on_shift_key }: InitialStateType) => ({
      selected_shifts_on_shift_key,
    }),
    shallowEqual,
  );

  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const onClick = (e: React.MouseEvent) => {
    if (!e.shiftKey) {
      if (selected_shifts_on_shift_key?.includes(shift)) {
        hoursDispatch({
          type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
          payload: selected_shifts_on_shift_key.filter((s) => shift.id !== s.id),
        });
      } else {
        if (selected_shifts_on_shift_key) {
          hoursDispatch({
            type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
            payload: [...selected_shifts_on_shift_key, shift],
          });
        } else {
          hoursDispatch({
            type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
            payload: [shift],
          });
        }
      }
    } else {
      hoursDispatch({
        type: 'SET_SELECTED_SHIFT',
        payload: shift,
      });
      hoursDispatch({
        type: 'SET_SHIFT_DRAWER_VISIBLE',
        payload: true,
      });
    }
  };

  return (
    <div
      onClick={onClick}
      className={`
        ${className}
        ${
          activeDepartment?.scheduleParams?.ghost_shifts && activeSection && activeSection !== shift.section?.id
            ? 'other-section'
            : ''
        }
        ${selected_shifts_on_shift_key?.some((s) => s.id == shift.id) && 'selected'}
      `}
    >
      <div className="card">U</div>
    </div>
  );
};

export default styled(Unaivailability)`
  position: relative;
  background: #f4f4f4;
  border-radius: 5px;
  border: 1px solid #d9d9d9;
  width: 95%;
  max-height: 40px;
  margin: 1px 0;
  text-align: left;
  color: ${colors.blue};
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  cursor: pointer;

  &.other-section {
    opacity: 0.15;
    transition: opacity 0.3s;
    &:hover {
      opacity: 0.8;
    }
  }
  
  &.selected {
    background-color: blue;
  }

  .card {
    font-size: 12px;
    color: white;
    text-transform: uppercase;
  }
`;
