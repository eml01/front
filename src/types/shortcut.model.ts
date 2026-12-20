export interface IShortcut {
  id?: string;
  name?: string;
  shortcut?: string;
  start?: number;
  end?: number;
  sectionId?: string;
  starthour?: number;
  startmin?: number;
  endmin?: number;
  endhour?: number;
  break_paid?: number | null;
  break_unpaid?: number | null;
  color: string;
}
