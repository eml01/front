export interface IAccountPricing {
  created_by: number;
  created_date: string;
  desc: string;
  id: string;
  modified_by: number | null;
  modified_date: string | null;
  price: number | null;
  ref_id: string;
  /** null = no override (use catalogue price); 0 = override to free; number = override price (centimes). */
  special_price: number | null;
  start_date: string;
  type: 'pack' | 'module';
  yearly: boolean;
}
