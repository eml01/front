interface AyErrorPattern {
  pattern: RegExp;
  key: string;
}

const AY_ERROR_PATTERNS: AyErrorPattern[] = [
  // Employee data
  {
    pattern: /The employee data is missing some Absolute You informations/i,
    key: 'AY_ERRORS.MISSING_AY_INFO',
  },
  {
    pattern: /The employee id field is required/i,
    key: 'AY_ERRORS.EMPLOYEE_ID_REQUIRED',
  },
  {
    pattern: /The employee is not linked to the planning/i,
    key: 'AY_ERRORS.EMPLOYEE_NOT_LINKED',
  },
  {
    pattern: /The employer id field is required/i,
    key: 'AY_ERRORS.EMPLOYER_ID_REQUIRED',
  },
  {
    pattern: /The started by field is required/i,
    key: 'AY_ERRORS.STARTED_BY_REQUIRED',
  },
  {
    pattern: /The education field is required/i,
    key: 'AY_ERRORS.EDUCATION_REQUIRED',
  },
  {
    pattern: /The transport field is required/i,
    key: 'AY_ERRORS.TRANSPORT_REQUIRED',
  },
  {
    pattern: /The eu citizen field is required/i,
    key: 'AY_ERRORS.EU_CITIZEN_REQUIRED',
  },
  {
    pattern: /The driving license must be between/i,
    key: 'AY_ERRORS.DRIVING_LICENSE_INVALID',
  },
  {
    pattern: /The driving license field is required/i,
    key: 'AY_ERRORS.DRIVING_LICENSE_REQUIRED',
  },
  {
    pattern: /The id front image field is required/i,
    key: 'AY_ERRORS.ID_FRONT_REQUIRED',
  },
  {
    pattern: /The id back image field is required/i,
    key: 'AY_ERRORS.ID_BACK_REQUIRED',
  },
  // Banking
  {
    pattern: /bic is invalid/i,
    key: 'AY_ERRORS.BIC_INVALID',
  },
  {
    pattern: /The iban field is required/i,
    key: 'AY_ERRORS.IBAN_REQUIRED',
  },
  {
    pattern: /The ssn field is required/i,
    key: 'AY_ERRORS.SSN_REQUIRED',
  },
  // Email
  {
    pattern: /This Email is already exists/i,
    key: 'AY_ERRORS.EMAIL_ALREADY_EXISTS',
  },
  // Address
  {
    pattern: /The street field is required/i,
    key: 'AY_ERRORS.STREET_REQUIRED',
  },
  {
    pattern: /The house number field is required/i,
    key: 'AY_ERRORS.HOUSE_NUMBER_REQUIRED',
  },
  {
    pattern: /The postal code field is required/i,
    key: 'AY_ERRORS.POSTAL_CODE_REQUIRED',
  },
  {
    pattern: /The city field is required/i,
    key: 'AY_ERRORS.CITY_REQUIRED',
  },
  {
    pattern: /The official.?street field is required/i,
    key: 'AY_ERRORS.OFFICIAL_STREET_REQUIRED',
  },
  {
    pattern: /The official.?house.?number field is required/i,
    key: 'AY_ERRORS.OFFICIAL_HOUSE_NUMBER_REQUIRED',
  },
  {
    pattern: /The official.?postal.?code field is required/i,
    key: 'AY_ERRORS.OFFICIAL_POSTAL_CODE_REQUIRED',
  },
  {
    pattern: /The official.?city field is required/i,
    key: 'AY_ERRORS.OFFICIAL_CITY_REQUIRED',
  },
  {
    pattern: /The birth.?place field is required/i,
    key: 'AY_ERRORS.BIRTH_PLACE_REQUIRED',
  },
  {
    pattern: /The birth.?place is not valid/i,
    key: 'AY_ERRORS.BIRTH_PLACE_INVALID',
  },
  {
    pattern: /The birth.?date must be a valid date/i,
    key: 'AY_ERRORS.BIRTH_DATE_INVALID',
  },
  // Schedule / Planning
  {
    pattern: /Planning more than 16 hours is not allowed/i,
    key: 'AY_ERRORS.PLANNING_OVER_16H',
  },
  {
    pattern: /Planning schedule is incorrect or overlapped/i,
    key: 'AY_ERRORS.PLANNING_OVERLAP',
  },
  {
    pattern: /planned end time exceeds the allowed limit.*age group/i,
    key: 'AY_ERRORS.PLANNING_AGE_LIMIT',
  },
  {
    pattern: /Schedule date and time are in past/i,
    key: 'AY_ERRORS.PLANNING_IN_PAST',
  },
  {
    pattern: /cannot plan more than three plannings for same date/i,
    key: 'AY_ERRORS.PLANNING_MAX_3_PER_DAY',
  },
  {
    pattern: /Planning already exists/i,
    key: 'AY_ERRORS.PLANNING_ALREADY_EXISTS',
  },
  {
    pattern: /cannot plan an employee for the complete week/i,
    key: 'AY_ERRORS.PLANNING_FULL_WEEK',
  },
  {
    pattern: /cannot be planned for more than 2 consecutive days/i,
    key: 'AY_ERRORS.PLANNING_MAX_CONSECUTIVE',
  },
  {
    pattern: /Past date cannot be cancelled/i,
    key: 'AY_ERRORS.PLANNING_PAST_CANCEL',
  },
  {
    pattern: /Should be more than pc minimum hours/i,
    key: 'AY_ERRORS.PLANNING_MIN_HOURS',
  },
  {
    pattern: /Shift.*or Ay_planning_id not found/i,
    key: 'AY_ERRORS.SHIFT_NOT_FOUND',
  },
  // Salary
  {
    pattern: /salary.*shold be heigher or equal/i,
    key: 'AY_ERRORS.SALARY_TOO_LOW',
  },
  // Access
  {
    pattern: /No access granted for the company/i,
    key: 'AY_ERRORS.NO_ACCESS',
  },
];

export const getAyErrorTranslationKey = (rawError: string): string | null => {
  for (const { pattern, key } of AY_ERROR_PATTERNS) {
    if (pattern.test(rawError)) {
      return key;
    }
  }
  return null;
};
