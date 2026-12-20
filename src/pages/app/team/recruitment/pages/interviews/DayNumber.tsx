import { Moment } from 'moment';
import React from 'react';

const DayNumber: React.FC<{ day: Moment; isToday: boolean }> = ({ day, isToday }) => (
  <span className={`day-number-badge${isToday ? ' is-today' : ''}`}>{day.format('D')}</span>
);

export default DayNumber;
