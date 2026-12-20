import React from 'react';
import { Modal } from 'antd';
import { act } from 'react-dom/test-utils';
import { render, screen, fireEvent } from '@testing-library/react';
import ExportDropdown from './ExportDropdown';
import AppContext from '@/pages/app/context';
import * as api from '../api';
import * as download from '@/lib/reportDownload';

jest.mock('../api', () => ({ exportPeriod: jest.fn(), fetchExports: jest.fn() }));
jest.mock('@/lib/reportDownload', () => ({ openReportDownload: jest.fn() }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
// The realtime channel is the path that broke in production: the tests used to run with no
// pusher at all, so the subscription never executed. A jest.mock factory may not close over
// anything, hence the module-level holder read through a getter.
jest.mock('@/components/PusherProvider', () => ({ usePusher: () => (global as any).__pusher }));
jest.mock('@/hooks/use-auth-state', () => ({ useAuthState: () => ({ userDetails: { id: '99' } }) }));

const queued = (over: any = {}) => ({
    id: 7, status: 'queued', format: 'csv', split_by_section: false, section_id: null, filename: null,
    blocked_by: null, messages: null, acknowledged_leave: false, acknowledged_inputs: false,
    requested_by: 99, created_at: '2026-09-20T10:00:00+00:00', download_url: null, ...over,
});

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) });
    jest.clearAllMocks();
    // CRA resets mock implementations between tests, so the channel is handed back each time.
    pusher.subscribe.mockReturnValue(channel);
    (global as any).__pusher = pusher;
});

const channel = { bind: jest.fn(), unbind: jest.fn() };
const pusher = { subscribe: jest.fn(() => channel), unsubscribe: jest.fn() };

const mount = (props: any = {}) => render(
    <AppContext.Provider value={{ state: { activeDepartmentId: '42', activeDepartment: { company: 'Test' }, hrPartners: [], sections: [] } } as any}>
        <ExportDropdown periodId={1} {...props} />
    </AppContext.Provider>
);

const askForCsv = async () => {
    fireEvent.click(screen.getByText('GLOBAL.EXPORT'));
    await act(async () => { fireEvent.click(await screen.findByText('CSV')); });
};

test('hands the request to the queue and says what is being prepared', async () => {
    (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued()] } });
    mount();
    await askForCsv();

    // Nothing is held open waiting for a file: the row is what the screen follows.
    expect(api.exportPeriod).toHaveBeenCalledWith('42', 1, 'csv', false, false, false, null);
    expect(await screen.findByText('Préparation de l’export')).toBeTruthy();
    expect(screen.getByText(/Mise à jour des congés et des repos/)).toBeTruthy();
    expect(screen.getByText(/restera dans l’onglet Exports/)).toBeTruthy();
});

test('the countdown starts again with each export, and stops with the dialog', async () => {
    // A Modal keeps its children mounted once opened, so a counter started on mount kept
    // running behind the closed dialog: the second export of a session opened on the first
    // one's total, and a user saw 3852 s on a job that had just been asked for.
    // Jest 26 defaults to legacy timers, which move setInterval but leave Date.now() where it
    // was. The counter reads the clock, so the clock has to move with them.
    jest.useFakeTimers('modern');
    jest.setSystemTime(new Date('2026-09-21T10:00:00Z'));
    try {
        (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
        (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued()] } });
        mount();
        await askForCsv();
        expect(await screen.findByText('0 s')).toBeTruthy();

        await act(async () => { jest.advanceTimersByTime(25000); });
        expect(screen.getByText('25 s')).toBeTruthy();
        // The step is read off that same count, so it moved on with it.
        expect(screen.getByText(/Construction du fichier/)).toBeTruthy();

        // The run ends, the dialog closes, and time passes with nothing being built.
        (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'ready', download_url: 'https://example.org/f.csv' })] } });
        await act(async () => { jest.advanceTimersByTime(3000); });
        expect(screen.queryByText('Préparation de l’export')).toBeNull();
        await act(async () => { jest.advanceTimersByTime(600000); });

        // A second export counts its own seconds, not the ten minutes since the first.
        (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued({ id: 8 }) } });
        (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ id: 8 })] } });
        await askForCsv();
        expect(await screen.findByText('0 s')).toBeTruthy();
        expect(screen.getByText(/Mise à jour des congés et des repos/)).toBeTruthy();
    } finally {
        jest.useRealTimers();
    }
});

test('downloads the file as soon as the run reports it ready', async () => {
    (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'ready', download_url: 'reports/download?path=x', filename: 'paie.csv' })] } });
    const onFinished = jest.fn();
    mount({ onFinished });
    await askForCsv();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2400)); });

    expect(download.openReportDownload).toHaveBeenCalledWith('reports/download?path=x');
    expect(onFinished).toHaveBeenCalled();
});

test('offers the waiver the job asked for, and relaunches carrying it', async () => {
    (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({
        status: 'needs_confirmation',
        blocked_by: 'leave',
        messages: ['Kamel Abib : Solde acquis insuffisant.'],
    })] } });
    mount();
    await askForCsv();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2200)); });

    expect(await screen.findByText('Exporter sans les congés de ces salariés ?')).toBeTruthy();
    expect(screen.getByText(/Kamel Abib/)).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByText('Exporter quand même').closest('button') as Element); });
    // The second run carries the acknowledgement the employer just gave, and only that one.
    expect((api.exportPeriod as jest.Mock).mock.calls[1]).toEqual(['42', 1, 'csv', false, true, false, null]);
    // And the question that was just answered leaves the screen, rather than stacking up with
    // the next one on top of it.
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 400)); });
    expect(document.querySelectorAll('.ant-modal-confirm').length).toBe(0);
});

test('a failure nobody can waive is reported plainly', async () => {
    (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'failed', messages: ['Cette période fermée ne possède pas de photographie.'] })] } });
    mount();
    await askForCsv();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2200)); });

    expect(await screen.findByText('Export impossible')).toBeTruthy();
    expect(screen.queryByText('Exporter quand même')).toBeNull();
});

afterEach(() => { act(() => { Modal.destroyAll(); }); });

test('listens on the caller’s own private channel for the file being ready', async () => {
    (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued()] } });
    const view = mount();

    expect(pusher.subscribe).toHaveBeenCalledWith('private-App.User.99.Department.42');
    expect(channel.bind.mock.calls.map((call) => call[0])).toEqual([
        'pay_france_export_generated',
        'pay_france_export_failed',
    ]);

    // A broadcast only tells the poll to stop waiting for its next tick.
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'ready', download_url: 'reports/download?path=y' })] } });
    await askForCsv();
    await act(async () => { channel.bind.mock.calls[0][1](); await Promise.resolve(); });
    expect(download.openReportDownload).toHaveBeenCalledWith('reports/download?path=y');

    await act(async () => { view.unmount(); });
    // Leaving the report lets go of the channel rather than piling subscriptions up.
    expect(channel.unbind).toHaveBeenCalledWith('pay_france_export_generated', expect.any(Function));
    expect(pusher.unsubscribe).toHaveBeenCalledWith('private-App.User.99.Department.42');
});

test('works without a realtime connection at all', async () => {
    (global as any).__pusher = undefined;
    (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'ready', download_url: 'reports/download?path=z' })] } });
    mount();
    await askForCsv();
    // Broadcasting is off by default per environment; the poll has to answer on its own.
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2400)); });
    expect(download.openReportDownload).toHaveBeenCalledWith('reports/download?path=z');
});

test('never leaves two questions stacked on the screen', async () => {
    (api.exportPeriod as jest.Mock)
        .mockResolvedValueOnce({ data: { export: queued() } })
        .mockResolvedValueOnce({ data: { export: queued({ id: 8 }) } });
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'needs_confirmation', blocked_by: 'leave', messages: ['Kamel Abib : solde insuffisant.'] })] } });
    mount();
    await askForCsv();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2200)); });
    expect(await screen.findByText('Exporter sans les congés de ces salariés ?')).toBeTruthy();

    // The next run is stopped by the other cause: the first question must give way to it.
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ id: 8, status: 'needs_confirmation', blocked_by: 'inputs', acknowledged_leave: true, messages: ['Arthur : avances.'] })] } });
    await act(async () => { fireEvent.click(screen.getByText('Exporter quand même').closest('button') as Element); });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2400)); });

    const asked = Array.from(document.querySelectorAll('.ant-modal-confirm-title')).map((node) => node.textContent);
    expect(asked).toEqual(['Exporter sans ces saisies de paie ?']);
});

describe('who goes into the file', () => {
    const team = [{ id: 5, name: 'DURAND Hélène' }, { id: 9, name: 'MARTIN Paul' }];

    test('is asked once the file is chosen, and sent with the request', async () => {
        (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
        (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued()] } });
        mount({ employees: team });
        await askForCsv();
        // Nothing leaves before the question is answered.
        expect(api.exportPeriod).not.toHaveBeenCalled();
        expect(screen.getByText('Exporter : CSV')).toBeTruthy();
        fireEvent.click(screen.getByText('Choisir les salariés'));
        fireEvent.click(screen.getByText('MARTIN Paul'));
        await act(async () => { fireEvent.click(screen.getByText('Exporter').closest('button') as Element); });
        expect(api.exportPeriod).toHaveBeenCalledWith('42', 1, 'csv', false, false, false, [5]);
    });

    test('and the same salariés go out again once a reserve is waived', async () => {
        (api.exportPeriod as jest.Mock).mockResolvedValue({ data: { export: queued() } });
        (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports: [queued({ status: 'needs_confirmation', blocked_by: 'leave', messages: ['Hélène Durand : solde insuffisant.'] })] } });
        mount({ employees: team });
        await askForCsv();
        fireEvent.click(screen.getByText('Choisir les salariés'));
        fireEvent.click(screen.getByText('MARTIN Paul'));
        await act(async () => { fireEvent.click(screen.getByText('Exporter').closest('button') as Element); });
        await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2200)); });
        await act(async () => { fireEvent.click((await screen.findByText('Exporter quand même')).closest('button') as Element); });
        expect((api.exportPeriod as jest.Mock).mock.calls[1]).toEqual(['42', 1, 'csv', false, true, false, [5]]);
    });
});
