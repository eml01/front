import {Moment} from "moment";

export type CreateUnavailabilityPayload = {
  days: string[];
  fullDay: boolean;
  type: 'UNAVAILABILITY' | 'DAYOFF';
  dayOffType?: string;
  endHour?: string
  startHour?: string
};

export type CreateUnavailabilityFormValues = {
  type: 'UNAVAILABILITY' | 'DAYOFF';
  fullDay: boolean;
  days: { date: [Moment, Moment] }[];
  startHour?: Moment;
  endHour?: Moment;
  dayOffType?: string;
};
