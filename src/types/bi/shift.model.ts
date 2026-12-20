export interface IBiShift {
  id: string;
  account_id: string;
  department_id: string;
  startdate: string;
  enddate: string;
  shift_duration: number;
  pause_paid: number;
  pause_unpaid: number;
  total_work: number;
  ressource_record_id: string;
  section: number | null;
  shyft_type: number;
  skills: string[];
  attributes: string[];
  price_per_hour: number;
}
