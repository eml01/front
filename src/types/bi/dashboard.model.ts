import { IBiDepartment } from './department.model';
import { IBiShift } from './shift.model';

export interface IBiDashboard {
  departments: IBiDepartment[];
  shifts: IBiShift[];
}
