export interface IShiftBlock {
  id: string;
  name: string;
  shortcode: string;
  section: string;
  start: number;
  end: number;
  pause_paid: number | null;
  pause_unpaid: number | null;
  background_color: string;
  shift_type: string;
  skills: string[];
  dayoff_type: string | null;
  dayoff_paid: boolean;
  dayoff_fullday: boolean;
  active?: boolean;
}
