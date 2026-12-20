export interface ITimesheetView {
  id: string;
  created?: boolean;
  name: string;
  users: string[];
  statuses: string[];
  skills: string[];
  sections: string[];
  attributes: string[];
  dayoffs: string[];
  tags: string[];
  hideColumns: { [key: string]: boolean };
  sort?: string;
}
