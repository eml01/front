import React from 'react';
import { getShiftsForUserOnDay } from '../data';
import { DraggedShiftInfo, DragOverCell, PlanningDay, Shift, User } from '../types';
import ShiftCard from './ShiftCard';

// Helper to sum hours for a day's shifts
import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { faClock, faUser } from '@fortawesome/free-regular-svg-icons';
import moment from 'moment';

function getTotalHoursForDay(day: PlanningDay, users: User[]) {
  let totalMinutes = 0;
  let usersWithShifts = 0;

  users.forEach((user) => {
    const shifts = getShiftsForUserOnDay(day, user.id);
    if (shifts.length > 0) {
      usersWithShifts += 1;
      shifts.forEach((shift) => {
        // start_time and end_time are in "HH:mm" format, use moment to calculate difference
        const start = moment(shift.start_time, 'HH:mm');
        const end = moment(shift.end_time, 'HH:mm');
        let shiftMinutes = end.diff(start, 'minutes');
        // Subtract total break duration if breaks are present
        if (Array.isArray(shift.breaks)) {
          const totalBreakMinutes = shift.breaks.reduce((sum, brk) => {
            if (brk && !isNaN(brk.duration)) {
              return sum + brk.duration;
            }
            return sum;
          }, 0);
          shiftMinutes -= totalBreakMinutes;
        }
        totalMinutes += shiftMinutes;
      });
    }
  });
  return {
    totalHours: (totalMinutes / 60).toFixed(2),
    usersWithShifts,
  };
}

interface PlanningGridProps {
  weekDays: PlanningDay[];
  users: User[];
  dragged: DraggedShiftInfo;
  dragOverCell: React.MutableRefObject<DragOverCell>;
  onMouseDown: (e: React.MouseEvent, fromDayIdx: number, fromUserId: string, shift: Shift) => void;
  onDragStart: (e: React.DragEvent, fromDayIdx: number, fromUserId: string, shift: Shift) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent, dayIdx: number, userId: string) => void;
  onDrop: (e: React.DragEvent, toDayIdx: number, toUserId: string) => void;
}

const PlanningGrid: React.FC<PlanningGridProps> = ({
  weekDays,
  users,
  dragged,
  dragOverCell,
  onMouseDown,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}) => {
  const { users: allUsers } = useAppState();
  // Precompute day stats for header
  const dayStats = weekDays.map((day) => getTotalHoursForDay(day, users));

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `180px repeat(${weekDays.length}, 1fr)`,
        border: '1px solid #ececec',
        borderRadius: 8,
        background: '#fff',
        boxShadow: '0 2px 8px rgba(106,130,251,0.04)',
        minWidth: 700,
      }}
    >
      {/* Header Row */}
      <div
        style={{
          background: '#f3e7e9',
          fontWeight: 600,
          padding: 12,
          borderBottom: '1px solid #ececec',
          borderRight: '1px solid #ececec',
        }}
      >
        User
      </div>
      {weekDays.map((day, idx) => {
        const stat = dayStats[idx];
        return (
          <div
            key={day.date}
            style={{
              background: '#f3e7e9',
              fontWeight: 600,
              padding: 12,
              borderBottom: '1px solid #ececec',
              borderRight: '1px solid #ececec',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <div>{day.day}</div>
            <div style={{ fontSize: 12, color: '#888' }}>{day.date.slice(5)}</div>
            <div
              style={{
                marginTop: 4,
                fontWeight: 400,
                fontSize: 13,
                color: '#888',
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <span>
                <Icon icon={faClock} />
                {stat.totalHours}h
              </span>
              <span style={{ color: '#b0b0b0', fontSize: 12 }}>
                <Icon icon={faUser} />
                {stat.usersWithShifts}
              </span>
            </div>
          </div>
        );
      })}
      {/* User Rows */}
      {users.map((user, userIdx) => {
        const data = allUsers.find((u) => u.recordId == user.id);

        // Check if this is a "user id 0" row (string or number)
        const isZeroUser = user.id === 0 || user.id === '0';

        // Calculate total hours for this user in the week (excluding shift breaks)
        let totalMinutes = 0;
        weekDays.forEach((day) => {
          const shifts = getShiftsForUserOnDay(day, user.id);
          shifts.forEach((shift) => {
            const start = moment(shift.start_time, 'HH:mm');
            const end = moment(shift.end_time, 'HH:mm');
            let minutes = end.diff(start, 'minutes');
            // Subtract break minutes if present
            if (shift.breaks && Array.isArray(shift.breaks) && shift.breaks.length > 0) {
              shift.breaks.forEach((br) => {
                if (br.duration) {
                  minutes -= br.duration;
                }
              });
            }
            totalMinutes += minutes;
          });
        });
        const totalHours = (totalMinutes / 60).toFixed(2);

        // hrHoursWeek from data, if available
        const hrHoursWeek = data?.hrHoursWeek;

        return (
          <React.Fragment key={user.id}>
            <div
              style={{
                fontWeight: 500,
                padding: 12,
                borderBottom: userIdx === users.length - 1 ? undefined : '1px solid #ececec',
                borderRight: '1px solid #ececec',
                background: isZeroUser ? colors.greenExtraLight : '#f8fafc',
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 2,
              }}
            >
              <span>{user.id == '0' ? 'Free shifts' : user.name}</span>
              {hrHoursWeek && (
                <span style={{ fontSize: 12, color: '#888', fontWeight: 400 }}>
                  {parseFloat(totalHours)}h/{hrHoursWeek}h
                </span>
              )}
            </div>
            {weekDays.map((day, dayIdx) => {
              const shifts = getShiftsForUserOnDay(day, user.id);
              const isDragOver =
                dragOverCell.current &&
                dragOverCell.current.dayIdx === dayIdx &&
                dragOverCell.current.userId === user.id;
              // If any shift in this cell is being dragged, mark the cell as being dragged
              const isBeingDragged =
                dragged &&
                dragged.fromDayIdx === dayIdx &&
                dragged.fromUserId === user.id &&
                shifts.some(
                  (s: Shift) => s.start_time === dragged.shift.start_time && s.end_time === dragged.shift.end_time,
                );

              return (
                <div
                  key={day.date + user.id}
                  data-day-idx={dayIdx}
                  data-userid={user.id}
                  style={{
                    padding: 5,
                    borderBottom: userIdx === users.length - 1 ? undefined : '1px solid #ececec',
                    borderRight: dayIdx === weekDays.length - 1 ? undefined : '1px solid #ececec',
                    minHeight: 40,
                    background: isDragOver
                      ? 'linear-gradient(90deg, #fc5c7d22 0%, #6a82fb22 100%)'
                      : isZeroUser
                      ? colors.greenExtraLight
                      : '#fff',
                    transition: 'background 0.2s',
                    position: 'relative',
                    cursor: shifts.length > 0 ? 'grab' : 'pointer',
                    opacity: isBeingDragged ? 0.3 : 1,
                  }}
                  onDragOver={(e) => onDragOver(e, dayIdx, user.id)}
                  onDrop={(e) => onDrop(e, dayIdx, user.id)}
                  onDragLeave={() => {
                    dragOverCell.current = null;
                  }}
                  // For custom drag preview, highlight cell on mouse over if dragging
                  onMouseEnter={() => {
                    if (dragged) {
                      dragOverCell.current = { dayIdx, userId: user.id };
                    }
                  }}
                  onMouseLeave={() => {
                    if (dragged) {
                      dragOverCell.current = null;
                    }
                  }}
                >
                  {shifts.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {shifts
                        .sort((a: Shift, b: Shift) => (a.start_time > b.start_time ? 1 : -1))
                        .map((shift: Shift, shiftIdx: number) => {
                          // Is this shift being dragged?
                          const isThisShiftDragged =
                            !!dragged &&
                            dragged.fromDayIdx === dayIdx &&
                            dragged.fromUserId === user.id &&
                            dragged.shift.start_time === shift.start_time &&
                            dragged.shift.end_time === shift.end_time;
                          return (
                            <ShiftCard
                              key={shift.start_time + '-' + shift.end_time + '-' + shiftIdx}
                              shift={shift}
                              isBeingDragged={isThisShiftDragged}
                              onMouseDown={(e) => onMouseDown(e, dayIdx, user.id, shift)}
                              onDragStart={(e) => onDragStart(e, dayIdx, user.id, shift)}
                              onDragEnd={onDragEnd}
                            />
                          );
                        })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default PlanningGrid;
