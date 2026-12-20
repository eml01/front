export type ConstraintPipe =
  | 'availability'
  | 'collective_agreement'
  | 'minor_protection'
  | 'local'
  | 'section'
  | 'custom';

export type Constraint = {
  type: string;
  title: string;
  // The sentence the API writes in the user's language: what a title the catalog does not know shows
  message?: string;
  details?: any;
  pipe?: ConstraintPipe;
  code?: string;
  hardFail?: boolean;
};

export type ShiftValidationFailure = {
  passed: false;
  errors: Record<string, Constraint[]>;
  warnings?: Record<string, Constraint[]>;
};

export type ConstraintGroups = {
  errors: Constraint[];
  warnings: Constraint[];
};

export type ConstraintFormat = 'hours' | 'minutes' | 'days' | 'count' | 'datetime';

export type ResolvedUnit = { unit: string; unitShort: string };
