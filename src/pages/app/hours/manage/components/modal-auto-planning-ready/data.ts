import moment from 'moment';
import { PlanningDay, Shift, User } from './types';

// Helper to get unique users from planning
export function getUniqueUsers(planning: PlanningDay[]): User[] {
  const userMap: Record<string, string> = {};
  planning.forEach((day) => {
    day.shifts.forEach((shift) => {
      userMap[shift.employee_id] = shift.employee_name;
    });
  });
  return Object.entries(userMap).map(([id, name]) => ({ id, name }));
}

// Helper to get all shifts for a user on a day (can be 0, 1, or more)
export function getShiftsForUserOnDay(planningDay: PlanningDay, userId: string) {
  return planningDay.shifts.filter((shift) => shift.employee_id === userId);
}

// Transformer: map AI JSON (suggested_planning) into internal PlanningDay[]
// Accepts objects like the provided planning_final.json
export function transformSuggestedPlanning(input: any): PlanningDay[] {
  if (!input) return [];

  if (Array.isArray(input.suggested_planning)) {
    return input.suggested_planning.map((day: any) => {
      const mappedShifts: Shift[] = Array.isArray(day.shifts)
        ? day.shifts.map((s: any) => {
            const normalizedSkills = Array.isArray(s.skills)
              ? s.skills.map((sk: any) => ({ skill_id: sk.id, skill_name: sk.name }))
              : null;
            const breaks = s.pause_minutes
              ? [
                  {
                    duration: typeof s.pause_minutes === 'string' ? parseFloat(s.pause_minutes) : s.pause_minutes,
                    type: 'min' as const,
                  },
                ]
              : [];
            return {
              employee_id: String(s.employee_id),
              employee_name: s.employee_name,
              employee_status: s.employee_status || s.employee_name,
              start_time: s.start_time,
              end_time: s.end_time,
              section: s.section ? { id: s.section.id, name: s.section.name } : null,
              skills: normalizedSkills,
              breaks,
            } as Shift;
          })
        : [];
      return {
        date: day.date,
        day: day.day,
        shifts: mappedShifts,
      } as PlanningDay;
    });
  }

  if (input.generated_schedule && Array.isArray(input.generated_schedule.shifts)) {
    const byDate = new Map<string, any[]>();

    input.generated_schedule.shifts.forEach((shift: any, index: number) => {
      const startDate = shift.start_date || (shift.start_datetime ? shift.start_datetime.split(' ')[0] : null);
      if (!startDate) return;

      if (!byDate.has(startDate)) {
        byDate.set(startDate, []);
      }

      const normalizedSkills = Array.isArray(shift.employee_skills)
        ? shift.employee_skills.map((skill: any, idx: number) => ({
            skill_id: Array.isArray(shift.employee_skill_ids) ? shift.employee_skill_ids[idx] ?? idx : idx,
            skill_name: typeof skill === 'string' ? skill : skill?.name ?? '',
          }))
        : null;

      const breaks = shift.pause_minutes
        ? [
            {
              duration: typeof shift.pause_minutes === 'string' ? parseFloat(shift.pause_minutes) : shift.pause_minutes,
              type: 'min' as const,
            },
          ]
        : [];

      const employeeId =
        shift.employee_id !== undefined && shift.employee_id !== null
          ? String(shift.employee_id)
          : `open-${startDate}-${index}`;

      byDate.get(startDate)!.push({
        employee_id: employeeId,
        employee_name: shift.employee_name || (shift.is_open_shift ? 'Open shift' : 'Unknown'),
        employee_status: shift.employee_status || (shift.is_open_shift ? 'OPEN' : ''),
        start_time: shift.start_time || (shift.start_datetime ? shift.start_datetime.split(' ')[1] : ''),
        end_time: shift.end_time || (shift.end_datetime ? shift.end_datetime.split(' ')[1] : ''),
        section: shift.section_id
          ? { id: shift.section_id, name: shift.section_name || '' }
          : shift.section
          ? { id: shift.section.id, name: shift.section.name }
          : null,
        skills: normalizedSkills,
        breaks,
      });
    });

    return Array.from(byDate.entries())
      .sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime())
      .map(([date, shifts]) => {
        const dayLabel = moment(date).format('dddd');
        return {
          date,
          day: dayLabel,
          shifts: shifts as Shift[],
        } as PlanningDay;
      });
  }

  return [];
}
