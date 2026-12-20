export interface ISwapShiftUser {
  id: string;
  record_id: string;
  name: string | null;
  last_name: string;
  first_name: string;
  status: string | null;
  user_proposed_id: string;
  swap_shift_user_id: string;
  swap_shift_id: string;
  admin_approved_at: number | null;
  user_approved_at: number | null;
  user_denied_at: number | null;
  shyft_id: number | null;
  hourly_rate: number;
  worktime_trimester: string;
  worktime_month: string;
  main_id: string;
}
