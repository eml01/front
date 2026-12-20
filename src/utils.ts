import { isPayrollLockError } from '@/components/PayrollLockRefusal';
import { PickerType } from '@/pages/app/hours/manage/redux/store';
import { V4ScheduleDimonas } from '@/pages/app/hours/manage/types';
// import * as Sentry from '@sentry/react';
import { message } from 'antd';
import { RcFile } from 'antd/lib/upload';
import _ from 'lodash';
import moment, { Moment } from 'moment';
import { ActionsType } from './actions';
import { SLUG_TO_LEGACY_MAP } from './constants/slug-to-legacy-map';
import i18n from './i18n';
import { V4DocumentVariables } from './pages/app/documents/types/index.types';
import colors from './styles/colors';
import { IDepartment } from './types/department.model';
import {
  FeatureGroup,
  FeatureGroupValue,
  FeatureSlug,
  FeatureSlugValue,
  PackSlug,
  PackSlugValue,
} from './types/feature-slugs.generated';
import { Features, FeaturesContext } from './types/features-context.model';
import { RESOURCE_TYPES } from './types/field.model';
import { IShift } from './types/shift.model';
import { USER_ROLES } from './types/user-role.model';

export const lioWeekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saterday', 'sunday'];

export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const PROFILE_TABS = [
  '/dashboard',
  '/profile',
  '/activity',
  '/counters',
  '/reports',
  '/documents',
  '/drive',
  '/dimona',
  '/notes',
];

export const SCHEDULE_VIEWS = [
  ['day', FeatureSlug.DAY_VIEW],
  ['ops', FeatureSlug.OPS_VIEW],
  ['week', FeatureSlug.WEEK_VIEW],
  ['services', FeatureSlug.SERVICE_VIEW],
  ['month', FeatureSlug.MONTH_VIEW],
];

export const OPS_INTERVALS = [
  ['00:00'],
  ['01:00'],
  ['02:00'],
  ['03:00'],
  ['04:00'],
  ['05:00'],
  ['06:00'],
  ['07:00'],
  ['08:00'],
  ['09:00'],
  ['10:00'],
  ['11:00'],
  ['12:00'],
  ['13:00'],
  ['14:00'],
  ['15:00'],
  ['16:00'],
  ['17:00'],
  ['18:00'],
  ['19:00'],
  ['20:00'],
  ['21:00'],
  ['22:00'],
  ['23:00'],
];

export const REGIME_TYPES = ['FULL', 'PART'];
export const REGIME_TYPES_ALL = ['FULL', 'PART', 'FLEX'];

export const MONTHS = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

export const capitalize = (s: string): string => {
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const ORDINAL_NUMBERS = [
  'ZEROTH',
  'FIRST',
  'SECOND',
  'THIRD',
  'FOURTH',
  'FIFTH',
  'SIXTH',
  'SEVENTH',
  'EIGHTH',
  'NINTH',
  'TENTH',
  'ELEVENTH',
  'TWELFTH',
  'THIRTEENTH',
  'FOURTEENTH',
  'FIFTEENTH',
  'SIXTEENTH',
  'SEVENTEENTH',
  'EIGHTEENTH',
  'NINETEENTH',
];

export function minutesToHoursAndOrMinutes(_minutes: number): string {
  let result = '';
  const minutesAbs = Math.abs(_minutes);
  let hours = Math.trunc(minutesAbs / 60);
  let minutes = Math.round(minutesAbs % 60);

  // Handle the case where minutes round up to 60
  if (minutes === 60) {
    hours += 1;
    minutes = 0;
  }

  if (_minutes < 0) {
    result += '-';
  }
  if (hours) {
    result += `${hours}${i18n.t('GLOBAL.HOUR_UNIT')}`;
  }
  if (minutes || hours === 0) {
    // Ensure minutes are shown when there are no hours
    result += `${hours ? minutes.toString().padStart(2, '0') : minutes}${hours ? '' : i18n.t('GLOBAL.MINUTE_UNIT')}`;
  }
  return result;
}

export function minutesToHours(_minutes: number, withSymbol = false): string {
  const result = Math.round((_minutes / 60 + Number.EPSILON) * 10) / 10;
  if (withSymbol) {
    return `${result}${i18n.t('GLOBAL.HOUR_UNIT')}`;
  }
  return `${result}`;
}

export function minutesToHoursAndMinutes(_minutes: number, withSymbol = false): string {
  const totalMinutes = Math.abs(_minutes);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = (totalMinutes % 60).toString().padStart(2, '0');
  if (withSymbol) {
    return `${_minutes < 0 ? '-' : _minutes > 0 ? '+' : ''}${hours}:${minutes}`;
  }
  return `${hours}:${minutes}`;
}

export function roundNumber(x: number, decimal = 2): number {
  return Math.round((x + Number.EPSILON) * 10 ** decimal) / 10 ** decimal;
}

export function minutesToHoursAndMinutes2(_minutes: number, withSymbol = false): string {
  const totalMinutes = Math.abs(_minutes);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.floor(totalMinutes % 60)
    .toString()
    .padStart(2, '0');
  if (withSymbol) {
    return `${_minutes < 0 ? '-' : _minutes > 0 ? '+' : ''}${hours}${i18n.t('GLOBAL.HOUR_UNIT')}${minutes}`;
  }
  return `${hours}${i18n.t('GLOBAL.HOUR_UNIT')}${minutes}`;
}

export function isNullOrUndefined(value: any): boolean {
  return value === null || value === undefined;
}

export function localDateToUnixUTC(date: Date): number {
  const local = moment(date);
  return moment(local.format('YYYY-MM-DD HH:mm:ss')).unix();
}

export function localMomentToUnixUTC(m: Moment): number {
  return moment(m.local().format('YYYY-MM-DD HH:mm:ss')).unix();
}

export function nowUnix(): number {
  const now = moment();
  return moment(now.format('YYYY-MM-DD HH:mm:ss')).unix();
}

export function pasteShiftDates(
  sourceStart: number,
  sourceEnd: number,
  newStart: number,
): { start: number; end: number } {
  const duration = sourceEnd - sourceStart;
  if (duration > 0) {
    return { start: newStart, end: newStart + duration };
  }
  const sourceEndMoment = moment.unix(sourceEnd);
  let end = moment
    .unix(newStart)
    .set({ hour: sourceEndMoment.hours(), minute: sourceEndMoment.minutes(), second: 0 })
    .unix();
  if (end <= newStart) {
    end += 86400;
  }
  return { start: newStart, end };
}

export function dataURItoBlob(dataURI: string): Blob {
  // convert base64 to raw binary data held in a string
  // doesn't handle URLEncoded DataURIs - see SO answer #6850276 for code that does this
  const byteString = atob(dataURI.split(',')[1]);

  // separate out the mime component
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];

  // write the bytes of the string to an ArrayBuffer
  const ab = new ArrayBuffer(byteString.length);

  // create a view into the buffer
  const ia = new Uint8Array(ab);

  // set the bytes of the buffer to the correct values
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }

  // write the ArrayBuffer to a blob, and you're done
  const blob = new Blob([ab], { type: mimeString });
  return blob;
}

export function getBlackOrWhiteContrast(hex: string): string {
  let r = 0,
    g = 0,
    b = 0;

  // 3 digits
  if (hex.length === 4) {
    r = parseInt('0x' + hex[1] + hex[1]) / 255;
    g = parseInt('0x' + hex[2] + hex[2]) / 255;
    b = parseInt('0x' + hex[3] + hex[3]) / 255;

    // 6 digits
  } else if (hex.length === 7) {
    r = parseInt('0x' + hex[1] + hex[2]) / 255;
    g = parseInt('0x' + hex[3] + hex[4]) / 255;
    b = parseInt('0x' + hex[5] + hex[6]) / 255;
  }

  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);

  const L = (max + min) / 2;
  return L > 0.65 ? '#000000' : '#FFFFFF';
}

export function valueForSearch(value: string | null | undefined | number): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const str = typeof value === 'string' ? value : String(value);
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function difference(object: any, base: any): any {
  function changes(object: any, base: any) {
    return _.transform(object, function (result: any, value, key) {
      if (!_.isEqual(value, base[key])) {
        result[key] = _.isObject(value) && _.isObject(base[key]) ? changes(value, base[key]) : value;
      }
    });
  }
  return changes(object, base);
}

export function getDisplayName(WrappedComponent: any): string {
  return WrappedComponent.displayName || WrappedComponent.name || 'Component';
}

export function isDescendant(parent: HTMLElement, child: HTMLElement): boolean {
  let node = child.parentNode;
  while (node) {
    if (node === parent) {
      return true;
    }
    node = node.parentNode;
  }
  return false;
}

export const getHtmlWithVariables = (html?: string) => {
  // callers pass editorRef.current?.getContent(): undefined when the
  // TinyMCE editor is not mounted (zoned/upload flows)
  if (!html) {
    return '';
  }

  const regex = /(<code.+?data\-key\="([a-zA-Z0-9_]+)".+?>)(.*?)(<\/code>)?/g;

  const htmlWithIds = html.replace(regex, (match: any, p1: string, p2: string) => {
    if (p2) {
      return `{{${p2}}}`;
    }
    return match;
  });

  return htmlWithIds;
};

export function getHtmlWithCodes(html: string, documentVariables: V4DocumentVariables | null): string {
  const regex = /\{\{(.*?)\}\}/g;
  const variablesMap = new Map<string, string>();

  const variables = variablesObjectToArray(documentVariables);

  for (const variable of variables) {
    const { id, label } = variable;
    variablesMap.set(id, label);
  }

  const htmlWithVariables = html.replace(regex, (match: any, capture: string) => {
    if (capture) {
      return `<code data-key="${capture}" class="mceNonEditable" contenteditable="false">${variablesMap.get(
        capture,
      )}</code>`;
    } else {
      return match;
    }
  });
  return htmlWithVariables;
}

export const variablesObjectToArray = (obj: V4DocumentVariables | null) => {
  if (obj == null) return [];

  const result: { id: string; label: string }[] = [];

  Object.entries(obj).forEach(([category, properties]) => {
    Object.entries(properties).forEach(([id, label]) => {
      result.push({ id, label });
    });
  });

  return result;
};

export const isset = (value: string | number | null | undefined) => {
  if (!value) {
    return false;
  }
  if (typeof value == 'string') {
    return (
      value !== '' && value !== '0' && value !== '0.0' && value !== '0.00' && value !== '0.000' && value !== '0.0000'
    );
  }
  if (typeof value == 'number') {
    return value !== 0 && value !== 0.0;
  }
};

export const TINYMCE_PLUGINS = [
  'advlist autolink lists link image charmap print preview anchor',
  'searchreplace visualblocks code fullscreen',
  'insertdatetime media table paste code help wordcount',
  'noneditable textpattern table advtable fullscreen code',
];

export const TINYMCE_TOOLBAR = [
  'undo redo | formatselect | fontsizeselect | fontselect |' +
    'forecolor | bold italic | backcolor | alignleft aligncenter ' +
    'alignright alignjustify | bullist numlist outdent indent | table |' +
    'removeformat | placeholders | code | fullscreen | help',
];

export const TINYMCE_CONTENT_STYLE = 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }';

export const DIMONA_WORKER_TYPES = ['OTH', 'STU', 'FLX', 'S17', 'O17'];

export function getResourceTranslated(resource: {
  name?: string | undefined;
  resourceType?: string | undefined;
}): string {
  let name = '';
  switch (resource?.resourceType) {
    case RESOURCE_TYPES.PHONE:
      name = i18n.t('GLOBAL.PHONE');
      break;
    case RESOURCE_TYPES.FIRSTNAME:
      name = i18n.t('GLOBAL.FIRSTNAME');
      break;
    case RESOURCE_TYPES.LASTNAME:
      name = i18n.t('GLOBAL.LASTNAME');
      break;
    case RESOURCE_TYPES.EMAIL:
      name = i18n.t('GLOBAL.EMAIL');
      break;
    default:
      name = resource?.name || '';
      break;
  }
  return name;
}

export function convertSomePropertiesToMoment(data: any, properties: string[]): any {
  const newData = { ...data };
  for (const property of properties) {
    const [rootProperty, ...rest] = property.split('.');
    newData[rootProperty] = rest.length
      ? convertSomePropertiesToMoment(newData[rootProperty], [rest.join('.')])
      : newData[rootProperty]
      ? moment(newData[rootProperty])
      : null;
  }
  return newData;
}

export function convertSomeMomentPropertiesToStringDate(data: any, properties: string[]): any {
  const newData = { ...data };
  for (const property of properties) {
    const [rootProperty, ...rest] = property.split('.');
    newData[rootProperty] = rest.length
      ? convertSomeMomentPropertiesToStringDate(newData[rootProperty], [rest.join('.')])
      : newData[rootProperty]?.format('YYYY-MM-DD');
  }
  return newData;
}

export const lighten = (hex: string, amt: number) => {
  if (hex.includes('rgb')) {
    hex = rgbToHex(hex);
  }

  if (hex === 'black') {
    hex = '#000001';
  }
  if (hex === 'white') {
    hex = '#ffffff';
  }
  var usePound = false;

  if (hex[0] == '#') {
    hex = hex.slice(1);
    usePound = true;
  }

  var num = parseInt(hex, 16);

  var r = (num >> 16) + amt;

  if (r > 255) r = 255;
  else if (r < 0) r = 0;

  var b = ((num >> 8) & 0x00ff) + amt;

  if (b > 255) b = 255;
  else if (b < 0) b = 0;

  var g = (num & 0x0000ff) + amt;

  if (g > 255) g = 255;
  else if (g < 0) g = 0;

  return (usePound ? '#' : '') + (g | (b << 8) | (r << 16)).toString(16);
};

export const hexToRgb = (hex: string) => {
  // Remove the "#" if it exists
  hex = hex.replace(/^#/, '');

  // Parse the hex color into RGB values
  const bigint = parseInt(hex, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;

  // Return the RGB values as an object
  return { r, g, b };
};

export const rgbToHex = (rgbString: string) => {
  // Extract the RGB values from the string
  const match = rgbString.match(/(\d+),\s*(\d+),\s*(\d+)/);

  if (!match) {
    // Handle invalid input
    throw new Error('Invalid RGB string format');
  }

  // Extract RGB values from the regex match
  const [, rStr, gStr, bStr] = match;
  const r = parseInt(rStr, 10);
  const g = parseInt(gStr, 10);
  const b = parseInt(bStr, 10);

  // Ensure that the values are within the valid range (0-255)
  const clamp = (value: number) => Math.min(255, Math.max(0, value));
  const clampedR = clamp(r);
  const clampedG = clamp(g);
  const clampedB = clamp(b);

  // Convert RGB to hex
  const hex = ((clampedR << 16) + (clampedG << 8) + clampedB).toString(16).padStart(6, '0');

  // Prepend "#" to the hex value
  return `#${hex}`;
};

export const getContrast = (hex: string, background: string = '#ffffff') => {
  if (!hex) {
    hex = colors.green;
  }

  if (hex.includes('rgb')) {
    hex = rgbToHex(hex);
  }

  if (hex === 'transparent') {
    hex = '#00000000'; // fully transparent black
  }

  if (hex === 'white') {
    hex = '#ffffff';
  }

  if (hex === 'black') {
    hex = '#000000';
  }

  hex = hex.replace('#', '');

  // Default to opaque if alpha not present
  let r = 0,
    g = 0,
    b = 0,
    a = 1;

  if (hex.length === 8) {
    r = parseInt(hex.substring(0, 2), 16);
    g = parseInt(hex.substring(2, 4), 16);
    b = parseInt(hex.substring(4, 6), 16);
    a = parseInt(hex.substring(6, 8), 16) / 255;
  } else if (hex.length === 6) {
    r = parseInt(hex.substring(0, 2), 16);
    g = parseInt(hex.substring(2, 4), 16);
    b = parseInt(hex.substring(4, 6), 16);
  } else if (hex.length === 3) {
    r = parseInt(hex[0] + hex[0], 16);
    g = parseInt(hex[1] + hex[1], 16);
    b = parseInt(hex[2] + hex[2], 16);
  }

  // Blend over background
  const bg = background.replace('#', '');
  const br = parseInt(bg.substring(0, 2), 16);
  const bg_ = parseInt(bg.substring(2, 4), 16);
  const bb = parseInt(bg.substring(4, 6), 16);

  const blendedR = Math.round((1 - a) * br + a * r);
  const blendedG = Math.round((1 - a) * bg_ + a * g);
  const blendedB = Math.round((1 - a) * bb + a * b);

  const yiq = (blendedR * 299 + blendedG * 587 + blendedB * 114) / 1000;
  return yiq >= 128 ? 'black' : 'white';
};

export const saveBlob = (blob: Blob, fileName: string) => {
  var a = document.createElement('a');
  document.body.appendChild(a);
  a.style.display = 'none';

  var url = window.URL.createObjectURL(blob);
  a.href = url;
  a.download = fileName;
  a.click();
  window.URL.revokeObjectURL(url);
};

export const getWindowSize = () => {
  const { innerWidth, innerHeight } = window;
  return { innerWidth, innerHeight };
};

export const handleError = (err: any, dispatch?: React.Dispatch<ActionsType>, key?: string) => {
  // Le verrou de paie a sa propre fenetre, ouverte par l'intercepteur : pas de
  // toast ni de banniere en plus, sinon le meme refus est dit deux fois.
  if (isPayrollLockError(err)) {
    return false;
  }

  if (key && (errorHasKey(err, key) || errorHasStartingWithKey(err, key))) {
    return true;
  } else {
    if (err && err.response && err.response.data && err.response.data.errors) {
      if (dispatch) {
        dispatch({
          type: 'SET_ERRORS',
          payload: Object.values(err.response.data.errors).flat(1) as string[],
        });
      } else {
        message.error(Object.values(err.response.data.errors).flat(1)[0]);
      }
    } else if (err && err.response && err.response.errors) {
      message.error(Object.values(err.response.errors).flat(1)[0]);
    } else {
      if (err) {
        // Sentry.captureException(err);
      }
      if (err && err.response) {
        message.error(i18n.t('GLOBAL.GENERAL_ERROR'));
      }
      if (err && err.name !== 'AxiosError' && err.request && err.request.status !== 0) {
        message.error(i18n.t('GLOBAL.GENERAL_ERROR'));
      }
    }
    return false;
  }
};

export const getErrors = (error: any): string[] => {
  if (error && error.response && error.response.errors) {
    return Object.values(error.response.errors).flat(1) as string[];
  }

  return [];
};

const errorHasKey = (err: any, key: string) => {
  if (err && err.response.status == 422 && err.response && err.response.data && err.response.data.errors) {
    const errorKeys = Object.keys(err.response.data.errors);
    if (!errorKeys.includes(key)) return false;
    return true;
  } else {
    return false;
  }
};

const errorHasStartingWithKey = (err: any, key: string) => {
  if (err && err.response.status == 422 && err.response && err.response.data && err.response.data.errors) {
    const filteredValuesArray = Object.keys(err.response.data.errors)
      .filter((key) => key.startsWith(key))
      .map((key) => err.response.data.errors[key]);

    if (filteredValuesArray.length <= 0) return false;
    return true;
  } else {
    return false;
  }
};

export const generateRandomColor = () => {
  const letters = '0123456789ABCDEF';
  let color = '#';

  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }

  return color;
};

export const createNumberRangeArray = (start: number, end: number) => {
  if (start > end) {
    start = 0;
    end = 23;
  }

  const result = [];
  for (let i = start; i <= end; i++) {
    result.push(i);
  }

  return result;
};

export const convertDecimalHourToTime = (decimalHour: number, format?: 'hhmm' | 'hh:mm' | 'h,m') => {
  // Calculate hours and minutes
  let hours = Math.floor(decimalHour);
  let minutes = Math.round((decimalHour - hours) * 60);

  if (minutes === 60) {
    hours += 1;
    minutes = 0;
  }

  // Format the time as "hh:mm"
  let timeFormatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  if (format == 'hhmm') {
    timeFormatted = minutesToHoursAndOrMinutes(decimalHour * 60);
  }

  if (format == 'h,m') {
    timeFormatted = `${decimalHour.toFixed(2)}`;
  }

  if (timeFormatted == '0.00' || timeFormatted == '') {
    timeFormatted = '-';
  }

  return timeFormatted;
};

export const getDatesInWeekWithinMonth = (year: number, month: number, weekNumber: number) => {
  const firstDayOfMonth = moment().year(year).month(month).date(1).startOf('day');
  const firstDayOfWeek = firstDayOfMonth.clone().startOf('week');
  const startOfWeek = firstDayOfWeek.clone().add(weekNumber - 1, 'weeks');
  const endOfWeek = startOfWeek.clone().endOf('week');
  const dates = [];

  for (let current = startOfWeek.clone(); current.isSameOrBefore(endOfWeek); current.add(1, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
  }

  return dates;
};

export const getDateInMonth = (year: number, month: number) => {
  const daysInMonth = moment().month(month).daysInMonth();
  const datesInMonth = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = moment()
      .year(year)
      .month(month - 1)
      .date(day);
    datesInMonth.push(date.format('YYYY-MM-DD'));
  }

  return datesInMonth;
};

export const getDatesBetweenDates = (start: moment.Moment, end: moment.Moment) => {
  const dates = [];
  const current = moment(start);

  while (current.isSameOrBefore(end, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current.add(1, 'day');
  }

  return dates;
};

export const createNumberArray = (start: number, end: number) => {
  if (start > end) {
    return [];
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

export const getWeeksInYear = (year: number) => {
  const lastDay = moment().year(year).month(11).date(31);
  return lastDay.isoWeek();
};

export const getBase64 = (file: RcFile): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

export const isAdmin = (role: string) => {
  return role == 'ADMIN' || role == USER_ROLES.ADMIN;
};

/**
 * Un shift verrouille reste modifiable par un admin : c'est le contournement
 * historique du cadenas de validation. Le verrou de periode de paie, lui, dit
 * lui-meme s'il bloque ce lecteur - le reglage d'audience peut inclure les
 * admins - et il n'y a alors aucun contournement.
 */
export const canEditLockedShift = (shift: { locked?: boolean; payrollLocked?: boolean }, role?: string | null) => {
  if (shift.payrollLocked) return false;
  if (!shift.locked) return true;

  return isAdmin(role ?? '') || role == 'SUPER-ADMIN';
};

export const isAdminOrHr = (role: string) => {
  return role == 'ADMIN' || role == USER_ROLES.ADMIN || role == 'HR' || role == USER_ROLES.HR;
};

export const isAdminHrOrPlanner = (role: string) => {
  return (
    role == 'ADMIN' ||
    role == USER_ROLES.ADMIN ||
    role == 'HR' ||
    role == USER_ROLES.HR ||
    role == 'PLANNING' ||
    role == USER_ROLES.PLANNING
  );
};

/**
 * Check if a feature is enabled for the current account (works for both old and new pricing).
 * - Checks in features.new first (new pricing slugs)
 * - Falls back to features.old via SLUG_TO_LEGACY_MAP (legacy feature codes)
 */
export const hasFeature = (features: Features, slug: FeatureSlugValue, skipOldFeatureCheck = false): boolean => {
  if (features.new && features.new.some((f) => f.slug === slug)) return true;
  if (skipOldFeatureCheck) return true;
  const legacyCode = SLUG_TO_LEGACY_MAP[slug];
  if (legacyCode === null) return features.old.length > 0;
  if (!legacyCode) return false;
  const legacy = features.old.find((f) => f.code === legacyCode);
  return legacy != undefined && legacy.installed;
};

/**
 * Check if at least one feature belongs to the given group.
 * Returns true for old pricing (to avoid blocking access).
 */
export const hasGroup = (features: Features, group: FeatureGroupValue): boolean => {
  if (features.old.length > 0) return true;
  return features.new.some((f) => f.group === group);
};

export const isInterimEnabled = (features: Features) => {
  return hasFeature(features, FeatureSlug.RANDSTAD) || hasFeature(features, FeatureSlug.TEMPOTEAM);
};

export const getInterimProvider = (features: Features): 'randstad' | 'tempoteam' | null => {
  if (hasFeature(features, FeatureSlug.RANDSTAD)) return 'randstad';
  if (hasFeature(features, FeatureSlug.TEMPOTEAM)) return 'tempoteam';
  return null;
};

export const isClockingAccount = (features: Features) => {
  return hasGroup(features, FeatureGroup.CLOCKING) && !hasGroup(features, FeatureGroup.PLANNING);
};

export const hasPack = (featuresContext: FeaturesContext | null, packName: PackSlugValue): boolean => {
  return featuresContext?.packs?.some((p) => p.packName === packName) ?? false;
};

/**
 * Is this person supplied by an outsource agency rather than hired by the
 * client? Everything that assumes a weekly contract with this client — the
 * contractual hours, the remaining balance — is meaningless for them, and
 * their name carries the agency's badge instead.
 */
export const isManagedByAgency = (user: { managedAgencies?: unknown[] } | null | undefined): boolean => {
  return (user?.managedAgencies?.length ?? 0) > 0;
};

/**
 * Logo an Outsource client runs the app under: the one of the agency it is
 * connected to, when that agency has uploaded one. Every other account, the
 * Outsource demo included, keeps the Shyfter logo.
 */
export const getOutsourceAgencyLogo = (
  department: IDepartment | null | undefined,
  featuresContext: FeaturesContext | null,
): string | null => {
  if (!hasPack(featuresContext, PackSlug.OUTSOURCE)) return null;
  return department?.outsourceAgency?.logo ?? null;
};

/**
 * Week an account opens on: today, except for a demo, which opens on the last
 * complete week.
 *
 * A demo seeded with real clocked history has nothing to show on the days that
 * have not happened yet: opened on a Monday morning, its schedule and its
 * clockings are empty, and filling them would mean clocking shifts that never
 * took place. The week before is the one that has something to say.
 */
export const landingWeek = (
  department: IDepartment | null | undefined,
  featuresContext: FeaturesContext | null,
): Moment => {
  const today = now(department?.timezone);
  if (!department?.demoContent || !hasPack(featuresContext, PackSlug.OUTSOURCE)) {
    return today;
  }

  return today.subtract(1, 'week');
};

export const getPosSectionsQuota = (
  featuresContext: FeaturesContext | null,
): { quantity: number | null; used: number } => {
  const feature = featuresContext?.features?.find((f) => f.slug === FeatureSlug.POINT_OF_SALE);
  // The point-of-sale quota only applies to sections when its scope is 'sections'.
  // The allowed count is the purchased quantity + 1.
  const enforced = !!feature && feature.scope === 'sections';
  return { quantity: enforced ? feature!.quantity + 1 : null, used: feature?.used ?? 0 };
};

export const isCountry = (department: IDepartment, countries: string[]) => {
  return countries.includes(department.countryCode!);
};

export const isTrial = (department: IDepartment) => {
  return ['TRIAL', 'TRIAL_CONFIRMED', 'TRIAL_UNCONFIRMED', 'TRIAL_CANCELLED'].includes(department.accountType!);
};

export const formatPrice = (
  number: number,
  activeDepartment?: IDepartment,
  maxFormatDigits: number = 2,
  minimumFractionDigits?: number,
) => {
  // Determine the currency symbol
  const currencySymbol =
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: activeDepartment?.currency || 'EUR',
    })
      .formatToParts(1)
      .find((part) => part.type === 'currency')?.value || '€';

  // Format the number with spaces for thousands and commas for decimals
  const formattedNumber = new Intl.NumberFormat('fr-BE', {
    style: 'decimal',
    minimumFractionDigits: minimumFractionDigits ?? 0,
    maximumFractionDigits: maxFormatDigits,
  })
    .format(Number(number))
    .replace(/\s/g, '.'); // Replace dot with comma for decimal separator

  return `${formattedNumber} ${currencySymbol}`;
};

export const now = (timezone?: string | null) => {
  return moment(
    moment()
      .tz(timezone || 'Europe/Brussels')
      .format('YYYY-MM-DD HH:mm:ss'),
  );
};

export const getHoursBefore = (momentDate: moment.Moment) => {
  const currentMoment = moment(momentDate);
  const hoursBeforeCurrent = [];

  for (let i = 0; i < currentMoment.hours(); i++) {
    hoursBeforeCurrent.push(i);
  }

  return hoursBeforeCurrent;
};

export const getMinutesBefore = (momentDate: moment.Moment) => {
  const currentMoment = moment(momentDate);
  const minutesBeforeCurrent = [];

  for (let i = 0; i < currentMoment.minutes(); i++) {
    minutesBeforeCurrent.push(i);
  }

  return minutesBeforeCurrent;
};

export const getFullWeeksBetween = (startDate: moment.Moment, endDate: moment.Moment) => {
  const daysDiff = endDate.diff(startDate, 'days');
  const fullWeeks = Math.ceil(daysDiff / 7);
  return fullWeeks;
};

export const DAYS_MAPPING: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export const METRILIO_ALLOWED_DEPTS = [
  '3101',
  '3148',
  '4072',
  '4073',
  '4074',
  '4075',
  '4076',
  '4077',
  '4078',
  '4079',
  '4080',
  '4081',
  '4160',
  '5616',
  '8231',
  '9724',
];

export const SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS = [
  'emile.lahdo@shyfter.co',
  'lionel.hermans@gmail.com',
  'aw@freshnchic.be',
];

export const SUPER_ADMIN_ACCOUNT_OPTIONS_ALLOWED_EMAILS = [
  'emile.lahdo@shyfter.co',
  'brice.feron@shyfter.co',
  'lionel.hermans@gmail.com',
];

export const SUPER_ADMIN_AI_ALLOWED_EMAILS = [
  'emile.lahdo@shyfter.co',
  'brice.feron@shyfter.co',
  'lionel.hermans@gmail.com',
];

export const SUPER_ADMIN_ACCOUNTING_SALES_EMAILS = [
  'emile.lahdo@shyfter.co',
  'lionel.hermans@gmail.com',
  'aw@freshnchic.be',
  'brice.feron@shyfter.co',
  'elena@shyfter.co',
  'thomas.vansichelen@shyfter.co',
  'leopol.villain@shyfter.co',
];

export const SUPER_ADMIN_DELETED_PROFILES_EMAILS = [
  'emile.lahdo@shyfter.co',
  'lionel.hermans@gmail.com',
  'marie.altieri@shyfter.co',
  'helene.lebbe@shyfter.co',
  'valeria.zapata@shyfter.co',
];

export const convertUtcToTimezoneDateAndTime = (
  dateString: string,
  activeDepartment?: IDepartment,
  format: string = 'L HH:mm',
) => {
  return moment(dateString).isUTC()
    ? moment
        .utc(dateString)
        .tz(activeDepartment?.timezone || 'Europe/Brussels')
        .format(format)
    : moment(dateString).format(format);
};

export const shouldApplyBelgianVAT = (
  countryCode: string,
  vatValidated: boolean,
): { apply: boolean; europe: boolean } => {
  // EU countries (add or modify as needed)
  const euCountries: string[] = [
    'AL',
    'AD',
    'AM',
    'AT',
    'AZ',
    'BY',
    'BE',
    'BA',
    'BG',
    'HR',
    'CY',
    'CZ',
    'DK',
    'EE',
    'FI',
    'FR',
    'GE',
    'DE',
    'GR',
    'HU',
    'IS',
    'IE',
    'IT',
    'KZ',
    'XK',
    'LV',
    'LI',
    'LT',
    'LU',
    'MT',
    'MD',
    'MC',
    'ME',
    'NL',
    'MK',
    'NO',
    'PL',
    'PT',
    'RO',
    'RU',
    'SM',
    'RS',
    'SK',
    'SI',
    'ES',
    'SE',
    'CH',
    'TR',
    'UA',
    'VA',
  ];

  // Check if the country is Belgium
  if (countryCode === 'BE') {
    return { apply: true, europe: true };
  }

  // Check if the country is outside the EU
  if (!euCountries.includes(countryCode)) {
    return { apply: false, europe: false };
  }

  // Check if the VAT number is validated
  if (vatValidated) {
    return { apply: false, europe: true };
  }

  // If the VAT number is not validated, apply the 21% VAT
  return { apply: true, europe: true };
};

export const capitaliseEveryWord = (text: string) => text.replace(/(?:^|\s)(\S)/g, (c) => c.toUpperCase());

export const generateShades = (hex: string) => {
  function shadeColor({ r, g, b }, percent) {
    const newR = Math.min(255, Math.max(0, Math.round(r * (1 + percent))));
    const newG = Math.min(255, Math.max(0, Math.round(g * (1 + percent))));
    const newB = Math.min(255, Math.max(0, Math.round(b * (1 + percent))));
    return rgbToHex(`${newR}, ${newG}, ${newB}`);
  }

  const rgb = hexToRgb(hex);
  return [
    shadeColor(rgb, -0.3), // Darker shade
    shadeColor(rgb, 0.3), // Light shade
    shadeColor(rgb, 0.6), // Lighter shade
  ];
};

export type Language = 'fr' | 'nl' | 'en' | 'es';

export type AccountType =
  | 'ONBOARDING'
  | 'ONBOARDING FINISHED'
  | 'PAID'
  | 'BLOCKED'
  | 'CHURN'
  | 'INACTIVE'
  | 'FREE'
  | 'RGPD'
  | 'TRIAL'
  | 'FREE TRIAL';

export const appendToFilename = (fileName: string, appendText: string): string => {
  const lastDotIndex = fileName.lastIndexOf('.');

  const name = fileName.substring(0, lastDotIndex);
  const extension = fileName.substring(lastDotIndex);

  const newFileName = `${name}_${appendText}${extension}`;

  return newFileName;
};

export const weatherIconMapper = (icon: string) => {
  switch (icon) {
    case '01d':
      return 'icon-sun';
    case '02d':
      return 'icon-cloud-sun';
    case '03d':
    case '04d':
      return 'icon-cloud';
    case '09d':
    case '10d':
      return 'icon-rain';
    case '11d':
      return 'icon-cloud-flash';
    case '13d':
      return 'icon-snow';
    case '50d':
      return 'icon-wind';
    default:
      return '';
  }
};

export const getDatePickerRangeByType = (selectedDate: Moment, range: PickerType) => {
  switch (range) {
    case 'day':
      return [selectedDate, selectedDate];

    case 'week':
    case 'services':
      return [selectedDate.clone().startOf('isoWeek'), selectedDate.clone().endOf('isoWeek')];

    case 'month':
      return [selectedDate.clone().startOf('month'), selectedDate.clone().endOf('month')];

    default:
      return [selectedDate, selectedDate];
  }
};

export const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const deg2rad = (deg: number): number => {
    return deg * (Math.PI / 180);
  };

  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export type DimonaCoverage = 'planned' | 'clocking' | 'partial';

type ShiftDimonaWindows = { planned: [Moment, Moment]; clocked: [Moment, Moment] | null };

const COVERAGE_ORDER: DimonaCoverage[] = ['planned', 'clocking', 'partial'];

const getShiftDimonaWindows = (shift: IShift): ShiftDimonaWindows => {
  const clockings = (shift.clocking || []).filter(({ start }) => !!start);

  return {
    planned: [moment(shift.startDate), moment(shift.endDate)],
    clocked: clockings.length
      ? [
          moment.unix(Math.min(...clockings.map(({ start }) => start!))),
          moment.unix(Math.max(...clockings.map(({ end }) => end || moment(shift.endDate).unix()))),
        ]
      : null,
  };
};

const getDimonaCoverage = (
  { startDate, endDate }: V4ScheduleDimonas,
  { planned, clocked }: ShiftDimonaWindows,
): DimonaCoverage | null => {
  const dStart = moment(startDate);
  const dEnd = moment(endDate);

  const isDayBound =
    dStart.utc().format('HH:mm') === '00:00' || dEnd.utc().format('HH:mm') === '00:00' || dStart.isSame(dEnd);

  // Day-bound dimona (UTC midnight or zero-duration): compare at day granularity
  if (isDayBound) {
    const coversDay = ([start]: [Moment, Moment]) =>
      dStart.isSameOrBefore(start, 'day') && dEnd.isSameOrAfter(start, 'day');

    if (coversDay(planned)) {
      return 'planned';
    }

    return clocked && coversDay(clocked) ? 'clocking' : null;
  }

  const covers = ([start, end]: [Moment, Moment]) =>
    dStart.isSameOrBefore(start, 'minute') && dEnd.isSameOrAfter(end, 'minute');
  const overlaps = ([start, end]: [Moment, Moment]) => dStart.isBefore(end, 'minute') && dEnd.isAfter(start, 'minute');

  if (covers(planned)) {
    return 'planned';
  }

  if (clocked && covers(clocked)) {
    return 'clocking';
  }

  return overlaps(planned) || (clocked && overlaps(clocked)) ? 'partial' : null;
};

/**
 * The dimona a shift falls under, and how much of the shift it declares. A
 * clocking-driven declaration is created at clock-in and corrected at clock-out,
 * so arriving 34 minutes late moves its start past the planned one while the work
 * stays fully declared - `clocking`, not a hole. `partial` is the declaration that
 * covers neither the planned nor the clocked hours, which does leave one (BUG-4938).
 */
export const getShiftDimona = (
  dimonas: V4ScheduleDimonas[],
  userMainId: string,
  shift: IShift,
): (V4ScheduleDimonas & { dimonaSingleDay: boolean; coverage: DimonaCoverage }) | null => {
  const windows = getShiftDimonaWindows(shift);
  const matches = dimonas
    .filter(({ resourceMainId }) => resourceMainId === userMainId)
    .map((dimona) => ({ dimona, coverage: getDimonaCoverage(dimona, windows) }));

  const match = COVERAGE_ORDER.map((rank) => matches.find(({ coverage }) => coverage === rank)).find(Boolean);

  if (!match || !match.coverage) {
    return null;
  }

  const { dimona } = match;

  return {
    ...dimona,
    coverage: match.coverage,
    dimonaSingleDay:
      moment(dimona.startDate).utc().format('HH:mm') === '00:00' ||
      moment(dimona.endDate).utc().format('HH:mm') === '00:00' ||
      moment(dimona.endDate).diff(dimona.startDate) < 12,
  };
};

export const getCoveringDimona = (
  dimonas: V4ScheduleDimonas[],
  userMainId: string,
  shift: IShift,
): (V4ScheduleDimonas & { dimonaSingleDay: boolean }) | null => {
  const dimona = getShiftDimona(dimonas, userMainId, shift);

  return dimona && dimona.coverage !== 'partial' ? dimona : null;
};

export const stringToHslColor = (str: string, saturation = 70, lightness = 50) => {
  let hash = 0;

  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Use hash to determine hue (0 - 360)
  const hue = Math.abs(hash) % 360;

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

export const formatValue = (value: number, maxFormatDigits: number = 2, suffix: string = '') => {
  // Format the number with spaces for thousands and commas for decimals
  const formattedNumber = new Intl.NumberFormat('fr-BE', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFormatDigits,
  })
    .format(Number(value))
    .replace(/\s/g, '.'); // Replace dot with comma for decimal separator

  return `${formattedNumber}${suffix}`;
};

/**
 * react-phone-input-2 hands its onChange the digits only, dropping the leading +
 * the widget itself displays. The v4 endpoints parse a phone with the department
 * country as the default region, so a foreign number arriving without the + is
 * read as a local one and rejected: +33 6 47 46 06 70 posted as 33647460670 is an
 * invalid 11-digit Belgian number, while a Belgian number survives because its
 * own 32 prefix is stripped as the country code (BUG-4914).
 *
 * Returns '' for an empty field, so callers can decide between omitting the key
 * and sending it blank.
 */
export const formatPhoneE164 = (phone: string): string => {
  const digits = phone.replace(/[^0-9]/g, '');
  return digits ? `+${digits}` : '';
};

export const getQueryParam = (key: string) => {
  return new URLSearchParams(window.location.search).get(key);
};

export const getSessionArray = (key: string): string[] => {
  const value = sessionStorage.getItem(key);
  if (!value) return [];

  try {
    const parsedValue = JSON.parse(value);
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch {
    return [];
  }
};
