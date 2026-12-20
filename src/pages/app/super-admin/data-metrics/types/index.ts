export type V4MrrResponse = {
  data: {
    date: string;
    amount: number;
    changeAmount: number;
    changePercentage: number;
    changePercentageLastYear: number;
  }[];
  meta: {
    mrr_current: {
      amount: number;
      changePercentage: number;
    };
    mrr_30_days_ago: {
      amount: number;
      changePercentage: number;
    };
    mrr_60_days_ago: {
      amount: number;
      changePercentage: number;
    };
    mrr_180_days_ago: {
      amount: number;
      changePercentage: number;
    };
    mrr_365_days_ago: {
      amount: number;
      changePercentage: number;
    };
  };
};

export type V4ArrResponse = {
  date: string;
  amount: number;
  changeAmount: number;
  changePercentage: number;
  changePercentageLastYear: number;
};

export type V4CustomersResponse = {
  date: string;
  count: number;
};

export type V4NewBusinessMrrResponse = {
  date: string;
  amount: number;
  changeAmount: number;
  changePercentage: number;
  changePercentageLastYear: number;
};

export type V4TurnoverResponse = {
  data: { date: string; amount: number }[];
  meta: {
    total_turnover: number;
  };
};

export type V4ChurnResponse = {
  date: string;
  revenueChurnAmount: number;
};

export type V4ClvResponse = {
  date: string;
  mrr: number;
  totalCustomersCount: number;
  churnedCustomersCount: number;
  customersStartOfMonthCount: number;
  arpa: number;
  churnRate: number;
  customersLifetimeValue: number;
};

export type V4NonRecurringResponse = {
  date: string;
  amount: number;
  changeAmount: number;
  changePercentage: number;
};

export type V4AverageSalePriceResponse = {
  data: {
    date: string;
    amount: number;
    changeAmount: number;
    changePercentage: number;
    changePercentageLastYear: number;
  }[];
  meta: {
    asp_current: {
      amount: number;
      changePercentage: number;
    };
    asp_30_days_ago: {
      amount: number;
      changePercentage: number;
    };
    asp_60_days_ago: {
      amount: number;
      changePercentage: number;
    };
    asp_180_days_ago: {
      amount: number;
      changePercentage: number;
    };
    asp_365_days_ago: {
      amount: number;
      changePercentage: number;
    };
  };
};

export type V4NetMrrChurnRateResponse = {
  date: string;
  percentage: number;
};

export type V4ArpaResponse = {
  data: {
    date: string;
    amount: number;
    changeAmount: number;
    changePercentage: number;
    changePercentageLastYear: number;
  }[];
  meta: {
    arpa_current: {
      amount: number;
      changePercentage: number;
    };
    arpa_30_days_ago: {
      amount: number;
      changePercentage: number;
    };
    arpa_60_days_ago: {
      amount: number;
      changePercentage: number;
    };
    arpa_180_days_ago: {
      amount: number;
      changePercentage: number;
    };
    arpa_365_days_ago: {
      amount: number;
      changePercentage: number;
    };
  };
};

export type V4MrrForCountriesResponse = {
  data: {
    country: string;
    analytics: {
      date: string;
      amount: number;
      changeAmount: number;
      changePercentage: number;
      changePercentageLastYear: number;
    }[];
  }[];
  meta: {
    [key in 'BE' | 'FR' | 'NL' | 'ES' | 'MA']: {
      mrr_current: {
        amount: number;
        changePercentage: number;
      };
      mrr_30_days_ago: {
        amount: number;
        changePercentage: number;
      };
      mrr_60_days_ago: {
        amount: number;
        changePercentage: number;
      };
      mrr_180_days_ago: {
        amount: number;
        changePercentage: number;
      };
      mrr_365_days_ago: {
        amount: number;
        changePercentage: number;
      };
    };
  };
};

export type V4MrrWithExcludedCountriesResponse = {
  data: {
    date: string;
    amount: number;
    changeAmount: number;
    changePercentage: number;
    changePercentageLastYear: number;
  }[];
  meta: {
    mrr_current: {
      amount: number;
      changePercentage: number;
    };
    mrr_30_days_ago: {
      amount: number;
      changePercentage: number;
    };
    mrr_60_days_ago: {
      amount: number;
      changePercentage: number;
    };
    mrr_180_days_ago: {
      amount: number;
      changePercentage: number;
    };
    mrr_365_days_ago: {
      amount: number;
      changePercentage: number;
    };
  };
};

export type V4MrrBreakdownResponse = {
  totalMRRMovement: number;
  churn: {
    total: number;
    count: number;
  };
  contraction: {
    total: number;
    count: number;
  };
  expansion: {
    total: number;
    count: number;
  };
  newbusiness: {
    total: number;
    count: number;
  };
  reactivation: {
    total: number;
    count: number;
  };
};

export type V4MrrBreakdownDetailsResponse = {
  data: {
    accountId: string;
    amount: number;
    company: string;
    date: string;
    subscriptionType: string;
  }[];
  meta: {
    total: number;
    last_page: number;
    current_page: number;
    per_page: number;
  };
};

export type V4MrrBreakdownActivity = {
  description: string;
  mrrMovement: number;
  type: string;
  date: string;
  customerName: string;
  customerUuid: string;
  accountId: number | null;
  departmentId: number | null;
};

export type V4MrrBreakdownActivitiesResponse = {
  entries: V4MrrBreakdownActivity[];
  hasMore: boolean;
  cursor: string | null;
};

export type V4FutureNewMrrResponse = {
  amount: number;
  accountsCounted: number;
  accountsTotal: number;
};

export type V4FutureNewMrrAccount = {
  accountId: number;
  departmentId: number;
  company: string;
  createdDate: string | null;
  cx: string | null;
  mrr: number;
  onboardingFee: number;
};

export type V4FutureNewMrrAccountsResponse = {
  accounts: V4FutureNewMrrAccount[];
};
