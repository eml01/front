/**
 * The button is the only route to a report, so what it must not do matters as much as what it does:
 * no tab is left behind for the file, and a refusal names which of the three reasons it was.
 */

const mockApi = jest.fn();
const mockMessageError = jest.fn();

jest.mock('@/api', () => ({ __esModule: true, default: (...args: unknown[]) => mockApi(...args) }));
jest.mock('@/i18n', () => ({ __esModule: true, default: { t: (key: string) => key } }));
jest.mock('antd', () => ({ message: { error: (...args: unknown[]) => mockMessageError(...args) } }));

// Required rather than imported so the mocks above are in place before the module reads them.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { openReportDownload, readReportDownloadTarget } = require('./reportDownload');

const PATH = '35/46/timesheets/timesheet_export_46_2026-07.xlsx';
const API_LINK = `https://staging-api.shyfter.app/api/v4/reports/download?departmentId=46&path=${encodeURIComponent(
  PATH,
)}`;
const CDN_URL = `https://shyfter-cdn.ams3.digitaloceanspaces.com/${PATH}`;
const SIGNED_URL = 'https://signed.test/timesheet.xlsx';

describe('readReportDownloadTarget', () => {
  it('reads the file and the department out of an api link', () => {
    expect(readReportDownloadTarget(API_LINK)).toEqual({ departmentId: '46', path: PATH });
  });

  it('passes a plain cdn url from an older notification through as the file', () => {
    expect(readReportDownloadTarget(CDN_URL)).toEqual({ departmentId: null, path: CDN_URL });
  });

  it('has nothing to download without a link', () => {
    expect(readReportDownloadTarget(null)).toBeNull();
    expect(readReportDownloadTarget('   ')).toBeNull();
  });
});

describe('openReportDownload', () => {
  let assign: jest.Mock;
  let open: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    assign = jest.fn();
    open = jest.fn();

    Object.defineProperty(window, 'location', { value: { assign }, writable: true });
    window.open = (open as unknown) as typeof window.open;
  });

  it('asks the api for the file the link names and goes to the url it hands back', async () => {
    mockApi.mockResolvedValue({ response: { url: SIGNED_URL } });

    await openReportDownload(API_LINK);

    expect(mockApi).toHaveBeenCalledWith(`reports/download?path=${encodeURIComponent(PATH)}&departmentId=46`);
    expect(assign).toHaveBeenCalledWith(SIGNED_URL);
  });

  it('opens no tab for the download, which would be left behind empty', async () => {
    mockApi.mockResolvedValue({ response: { url: SIGNED_URL } });

    await openReportDownload(API_LINK);

    expect(open).not.toHaveBeenCalled();
  });

  it('asks the reader to log back in rather than saying the report is gone', async () => {
    mockApi.mockRejectedValue({ status: 401 });

    await openReportDownload(API_LINK);

    expect(assign).not.toHaveBeenCalled();
    expect(mockMessageError).toHaveBeenCalledWith('GLOBAL.REPORT_DOWNLOAD_SESSION_EXPIRED');
  });

  it('says the export is gone when the file no longer exists', async () => {
    mockApi.mockRejectedValue({ status: 404 });

    await openReportDownload(API_LINK);

    expect(mockMessageError).toHaveBeenCalledWith('GLOBAL.REPORT_DOWNLOAD_GONE');
  });

  it('says nothing was asked for when the link holds no file', async () => {
    await openReportDownload(null);

    expect(mockApi).not.toHaveBeenCalled();
    expect(mockMessageError).toHaveBeenCalledWith('GLOBAL.MESSAGE_DOWNLOAD_ERROR');
  });
});
