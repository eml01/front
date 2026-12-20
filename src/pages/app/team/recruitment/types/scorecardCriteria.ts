export type CriterionResource = {
  id: string;
  name: string;
  description: string | null;
  order: number;
};

export type CriterionWritePayload = {
  name: string;
  description?: string | null;
  order: number;
};
