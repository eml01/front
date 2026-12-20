import api from '@/api';
import i18n from '@/i18n';
import { message } from 'antd';

/**
 * Report files sit in a private bucket, so nothing that gets stored can point at one: only a
 * short-lived signed url reaches a file, and it has to be minted at the moment somebody clicks.
 * A notification therefore stores a link to the api, and the api hands back a signed url when
 * asked with the caller's own token.
 *
 * That token only exists in JS, which is why these links cannot simply be opened: `window.open`
 * is a browser navigation, it carries no Authorization header, and there is no cookie session to
 * fall back on. The link has to be fetched first, and the url that comes back is what opens.
 */

export interface ReportDownloadTarget {
  /** Null when the stored link names no department, and the active one is used instead. */
  departmentId: string | null;
  path: string;
}

const ENDPOINT = 'reports/download';

/**
 * Takes the file and the department out of whatever a notification stored, and nothing else - in
 * particular not the host, which differs between v3, v4 and environments.
 *
 * Notifications written before the bucket was closed hold a plain cdn url rather than an api
 * link. The endpoint resolves one of those back to a storage key, so it is passed through as the
 * path instead of being rejected and those notifications keep working.
 */
export const readReportDownloadTarget = (link: unknown): ReportDownloadTarget | null => {
  if (typeof link !== 'string') {
    return null;
  }

  const stored = link.trim();

  if (!stored) {
    return null;
  }

  const separator = stored.indexOf('?');
  const query = new URLSearchParams(separator === -1 ? '' : stored.slice(separator + 1));
  const path = query.get('path');

  if (path) {
    return { departmentId: query.get('departmentId'), path };
  }

  return {
    departmentId: null,
    path: separator === -1 ? stored : stored.slice(0, separator),
  };
};

/**
 * The endpoint says why it refused, and each reason asks something different of the reader: log
 * back in, ask someone with access, or accept the export is gone and run it again.
 */
export const reportDownloadErrorKey = (status?: number): string => {
  switch (status) {
    case 401:
      return 'GLOBAL.REPORT_DOWNLOAD_SESSION_EXPIRED';
    case 403:
      return 'GLOBAL.REPORT_DOWNLOAD_FORBIDDEN';
    case 404:
      return 'GLOBAL.REPORT_DOWNLOAD_GONE';
    default:
      return 'GLOBAL.MESSAGE_DOWNLOAD_ERROR';
  }
};

export const fetchReportDownloadUrl = async (target: ReportDownloadTarget): Promise<string> => {
  const query = new URLSearchParams({ path: target.path });

  if (target.departmentId) {
    query.set('departmentId', target.departmentId);
  }

  const { response } = await api<{ url: string }>(`${ENDPOINT}?${query.toString()}`);

  return response?.url;
};

export const openReportDownload = async (link: unknown): Promise<void> => {
  const target = readReportDownloadTarget(link);

  if (!target) {
    message.error(i18n.t(reportDownloadErrorKey()));
    return;
  }

  try {
    const url = await fetchReportDownloadUrl(target);

    if (!url) {
      throw new Error('The report download endpoint returned no url.');
    }

    // No tab is opened for this. The api signs the url as an attachment, so the browser downloads it
    // and leaves the page where it was. A tab opened up front - which is what it takes to get one
    // past the pop-up blocker, the click being over by the time the url arrives - was left behind
    // empty instead: a download detaches from the tab it started in and never replaces its document.
    window.location.assign(url);
  } catch (error) {
    message.error(i18n.t(reportDownloadErrorKey((error as { status?: number } | null)?.status)));
  }
};
