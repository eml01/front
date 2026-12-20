export interface IUserStatus {
  id?: string;
  index?: number;
  name?: string;
  color?: string;
  background?: string;
  hourlyRate?: number;
  active?: boolean;
  counterIds?: string[];
  ay_id?: string | null;
  employerCostCoefficient: number;
}
