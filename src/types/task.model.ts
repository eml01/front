export interface ITask {
  id?: string;
  name?: string;
  start?: number;
  end?: number;
  color?: string;
  background?: string;
  shortCode?: string;
  taskTypeId?: string;
  active?: boolean;
  minutes?: number;
  day_subtract?: boolean;
}
