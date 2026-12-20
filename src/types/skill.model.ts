export interface ISkill {
  id?: string;
  name?: string;
  skill_name?: string;
  price?: number;
  color?: string;
  background?: string;
  active?: boolean;
  ay_category_id?: string | null;
  ay_function_id?: string | null;
}
