export type V4UpdateProField = {
  id: string;
  name: string;
};

export type V4UpdateProSettings = {
  data: {
    locationId: string | null;
    costCenterId: string | null;
    weeklyClockingSyncDay: number | null;
    weeklyClockingSyncHour: number | null;
  };
  fields: {
    locations: V4UpdateProField[];
    costCenters: V4UpdateProField[];
  };
};

export type UpdateUpdateProSettingsPayload = {
  locationId: number;
  costCenterId: number;
  weeklyClockingSyncDay: number | null;
  weeklyClockingSyncHour: number | null;
};
