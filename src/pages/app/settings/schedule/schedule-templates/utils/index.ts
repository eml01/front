import moment from 'moment';

export const REF_DATE = moment('2000-01-01');

export const parseTaskTimeToUnix = (val: string | null | undefined): number | null => {
  if (!val) return null;
  const m = moment(val, [
    'HH:mm',
    'HH:mm:ss',
    'YYYY-MM-DD',
    'YYYY-MM-DD HH:mm:ss',
    'YYYY-MM-DDTHH:mm',
    'YYYY-MM-DDTHH:mm:ss',
    moment.ISO_8601,
  ]);
  if (!m.isValid()) return null;
  return REF_DATE.clone()
    .hour(m.hour())
    .minute(m.minute())
    .second(m.second())
    .millisecond(0)
    .unix();
};

export const formatTaskUnixToApi = (unix: number): string =>
  moment.unix(unix).format('YYYY-MM-DD HH:mm:ss');
