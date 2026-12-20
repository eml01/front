export type FormClause = {
  hardFail?: boolean;
  condition?: { subject?: string; operator?: string; value?: string[] | number | number[] };
  constraint?: { metric?: string; operator?: string; value?: number | (number | string | undefined)[] | null };
};

export const emptyClause = (): FormClause => ({ hardFail: false, condition: {}, constraint: {} });
