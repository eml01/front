export type AccountMrrResponse = {
  date: string;
  customerId: number;
  amount: number;
};

export type AccountMrrUpdatePayload = {
  date: string;
  amount: number;
};
