import React from 'react';
import { Modal } from 'antd';
import { act } from 'react-dom/test-utils';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PaidLeaveTab from './PaidLeaveTab';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({
    prepareLeave: jest.fn(), fetchLeavePolicy: jest.fn(), fetchLeaveBalances: jest.fn(), fetchAbsenceTypes: jest.fn(),
    acquireLeave: jest.fn(), fetchLeaveHistory: jest.fn(), fetchReportInputs: jest.fn(),
    saveReportInputs: jest.fn(), synchronizeLeave: jest.fn(), saveLeavePolicy: jest.fn(),
    saveLeaveOpening: jest.fn(), saveLeaveMovement: jest.fn(),
}));
jest.mock('@/utils', () => ({ handleError: jest.fn() }));
jest.mock('../types', () => ({
    getEmployeeName: (employee: any) => ({ fullName: employee?.name ?? 'Camille Test' }),
    MONTHS: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
}));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
});
beforeEach(() => {
    jest.clearAllMocks();
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: { unit: 'ouvrables', reference_month: 6 } } });
    (api.fetchLeaveBalances as jest.Mock).mockResolvedValue({ data: { balances: { 7: { n: { acquired: 7.5, taken: 1, reserved: 0, balance: 6.5 }, n1: { acquired: 30, taken: 20, reserved: 0, balance: 10 }, older: { balance: 0 }, available: 16.5 } } } });
    (api.prepareLeave as jest.Mock).mockImplementation(() => (api.fetchLeaveBalances as jest.Mock)().then((result: any) => ({ data: { ...result.data, status: 'ready', issues: [] } })));
    (api.acquireLeave as jest.Mock).mockResolvedValue({ data: { movements: [{ employee_id: 7, month: '2026-08', quantity: 2.5 }] } });
});
const mount = (status = 'draft', employeeCount = 1) => render(
    <MemoryRouter initialEntries={['/app/reports/pay-france/1/leave']}>
        <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
            <PaidLeaveTab period={{ id: 1, status, start_date: '2026-08-01', end_date: '2026-08-31', worked_hours: Array.from({ length: employeeCount }, (_, index) => ({ employee_id: index + 7 })) } as any} />
        </AppContext.Provider>
    </MemoryRouter>
);
// The row actions moved into a dropdown: open it before asserting on an action.
const openActions = async () => {
    fireEvent.click(screen.getAllByText('Actions').find((node) => node.closest('button'))!);
    return screen.findByText('Solde de départ');
};
const actionItem = (label: string) => screen.getByText(label).closest('li');
test('shows acquired rights and available balance', async () => {
    mount();
    expect(await screen.findByText('16,5')).toBeTruthy();
    expect(api.prepareLeave).toHaveBeenCalledWith('42', 1);
});
test('automatically calculates without a simulation or synchronization step', async () => {
    mount();
    await screen.findByText('16,5');
    expect(api.prepareLeave).toHaveBeenCalledTimes(1);
    expect(api.acquireLeave).not.toHaveBeenCalled();
    expect(api.synchronizeLeave).not.toHaveBeenCalled();
    expect(screen.queryByText(/Simuler l’acquisition/)).toBeNull();
    expect(screen.queryByText('Synchroniser les CP du planning')).toBeNull();
});
test('closed payroll periods disable writes', async () => {
    mount('locked');
    await screen.findByText('16,5');
    expect(api.prepareLeave).not.toHaveBeenCalled();
    expect(api.fetchLeaveBalances).toHaveBeenCalledWith('42', 1);
    await openActions();
    expect(actionItem('Compléments Excel')?.className).toContain('ant-dropdown-menu-item-disabled');
});

test('waits for the report employee calculation before preparing leave', async () => {
    const renderTab = (calculating: boolean) => <MemoryRouter initialEntries={['/app/reports/pay-france/1/leave']}>
        <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
            <PaidLeaveTab calculating={calculating} period={{ id: 1, status: 'draft', worked_hours: [] } as any} />
        </AppContext.Provider>
    </MemoryRouter>;
    const view = render(renderTab(true));
    expect(api.prepareLeave).not.toHaveBeenCalled();
    await act(async () => { view.rerender(renderTab(false)); });
    expect(api.prepareLeave).toHaveBeenCalledWith('42', 1);
    // A report that simply keeps itself up to date says nothing.
    expect(screen.queryByText(/mettent à jour automatiquement/)).toBeNull();
});


afterEach(() => { act(() => { Modal.destroyAll(); }); });

test('explains a failed automatic preparation and offers retry', async () => {
    (api.prepareLeave as jest.Mock).mockRejectedValueOnce({ response: { status: 422, data: { errors: { paid_leave: ['Camille Test : vérifiez le contrat.'] } } } });
    mount();
    expect(await screen.findByText('Mise à jour des congés impossible')).toBeTruthy();
    expect(screen.getByText('Camille Test : vérifiez le contrat.')).toBeTruthy();
    fireEvent.click(screen.getByText('Fermer'));
    fireEvent.click(screen.getByText('Réessayer'));
    expect(await screen.findByText('16,5')).toBeTruthy();
    expect(api.prepareLeave).toHaveBeenCalledTimes(2);
});

const blockedReturn = {
    employee_id: 8, employee_name: 'Amadou Ba',
    messages: ['Amadou Ba : retour au travail non validé.\n\n1. Ouvrez HORAIRES et retrouvez ce salarié.'],
};
test('automatically handles valid employees and shows actionable incomplete cases', async () => {
    (api.prepareLeave as jest.Mock).mockResolvedValueOnce({ data: { balances: { 7: { available: 16.5 } }, issues: [blockedReturn] } });
    mount();
    await screen.findByText('16,5');
    expect(screen.getByText('1 salarié(s) nécessitent une information')).toBeTruthy();
    expect(screen.queryByText('Continuer avec les autres salariés ?')).toBeNull();
    fireEvent.click(screen.getByText('Voir quoi faire'));
    expect(await screen.findByText(/Ouvrez HORAIRES/)).toBeTruthy();
    expect(api.prepareLeave).toHaveBeenCalledTimes(1);
});

test('shows planning and balance issues together after the real calculation', async () => {
    const insufficient = { employee_id: 7, employee_name: 'Camille Test', messages: ['Solde insuffisant.'], help: 'Utilisez Solde de départ.' };
    (api.prepareLeave as jest.Mock).mockResolvedValueOnce({ data: { balances: {}, issues: [blockedReturn, insufficient] } });
    mount();
    await screen.findByText('2 salarié(s) nécessitent une information');
    fireEvent.click(screen.getByText('Voir quoi faire'));
    expect(await screen.findByText('Solde insuffisant.')).toBeTruthy();
    expect(screen.getByText(/Ouvrez HORAIRES/)).toBeTruthy();
    expect(screen.getByText('Utilisez Solde de départ.')).toBeTruthy();
});

test('read-only access never triggers automatic writes', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: { unit: 'ouvrables', reference_month: 6 }, can_prepare: false } });
    mount();
    await screen.findByText('16,5');
    expect(api.prepareLeave).not.toHaveBeenCalled();
    await openActions();
    expect(actionItem('Solde de départ')?.className).toContain('ant-dropdown-menu-item-disabled');
});

test('allows 50 and 100 rows per page and resets an out-of-range page', async () => {
    const { container } = mount('draft', 61);
    await screen.findByText('16,5');
    const rowCount = () => container.querySelectorAll('tbody tr[data-row-key]').length;
    expect(rowCount()).toBe(20);
    fireEvent.mouseDown(container.querySelector('.ant-pagination-options-size-changer .ant-select-selector')!);
    fireEvent.click(await screen.findByText('50 / page'));
    expect(rowCount()).toBe(50);
    fireEvent.click(container.querySelector('.ant-pagination-item-2')!);
    expect(rowCount()).toBe(11);
    fireEvent.mouseDown(container.querySelector('.ant-pagination-options-size-changer .ant-select-selector')!);
    fireEvent.click(await screen.findByText('100 / page'));
    expect(rowCount()).toBe(61);
    expect(container.querySelector('.ant-pagination-item-active')?.textContent).toBe('1');
});


test('reuses establishment settings and automatically prepares each period', async () => {
    const renderPeriod = (id: number) => <MemoryRouter initialEntries={['/app/reports/pay-france/1/leave']}>
        <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
            <PaidLeaveTab period={{ id, status: 'draft', end_date: id === 1 ? '2026-08-31' : '2026-09-30', worked_hours: [{ employee_id: 7 }] } as any} />
        </AppContext.Provider>
    </MemoryRouter>;
    const view = render(renderPeriod(1));
    await screen.findByText('16,5');
    view.rerender(renderPeriod(2));
    await screen.findByText('16,5');
    expect(api.prepareLeave).toHaveBeenNthCalledWith(1, '42', 1);
    expect(api.prepareLeave).toHaveBeenNthCalledWith(2, '42', 2);
    expect(api.saveLeavePolicy).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
});

test('refreshes automatically after returning from the planning window', async () => {
    mount();
    await screen.findByText('16,5');
    await act(async () => { fireEvent(window, new Event('focus')); });
    expect(api.prepareLeave).toHaveBeenCalledTimes(2);
});

test('sorts a counter column and links each salarié to their profile', async () => {
    (api.prepareLeave as jest.Mock).mockResolvedValue({ data: { status: 'ready', issues: [], balances: {
        7: { n: { acquired: 7.5, taken: 1, reserved: 0, balance: 6.5 }, n1: { acquired: 30, taken: 20, reserved: 0, balance: 10 }, older: { balance: 0 }, available: 16.5 },
        8: { n: { acquired: 2, taken: 0, reserved: 0, balance: 2 }, n1: { acquired: 0, taken: 0, reserved: 0, balance: 0 }, older: { balance: 0 }, available: 2 },
    } } });
    const { container } = mount('draft', 2);
    await screen.findByText('16,5');
    const availableColumn = () => Array.from(container.querySelectorAll('.ant-table-tbody .ant-table-row'))
        .map((row) => row.children[10]?.textContent);
    expect(availableColumn()).toEqual(['16,5', '2']);
    fireEvent.click(screen.getByText('Disponible'));
    expect(availableColumn()).toEqual(['2', '16,5']);
    expect(container.querySelector('a[href="/app/team/collaborators/7/dashboard"]')).toBeTruthy();
});

test('explains each row action and still opens it', async () => {
    mount();
    await screen.findByText('16,5');
    await openActions();
    expect(screen.getByText(/Reprendre les jours acquis et déjà pris/)).toBeTruthy();
    expect(screen.getByText(/Enregistrer, corriger ou annuler à la main/)).toBeTruthy();
    expect(screen.getByText(/compteur de départ, sorties, salaire/)).toBeTruthy();
    expect(screen.getByText(/acquisitions, prises, réservations/)).toBeTruthy();
    fireEvent.click(screen.getByText('Mouvement'));
    expect(await screen.findByText('Prise, réservation ou annulation')).toBeTruthy();
});

test('marks the N-1 and N counters as two separate blocks', async () => {
    const { container } = mount();
    await screen.findByText('16,5');
    // Header and body cells of a counter share its class, so the tint covers the whole block.
    const cells = (selector: string) => Array.from(container.querySelectorAll(selector))
        .filter((cell) => /bucket-n\b|bucket-n1\b/.test(cell.className));
    expect(cells('.ant-table-thead th').map((th) => th.textContent)).toEqual([
        'N-1', 'N', 'Acquis', 'Pris', 'Réservés', 'Solde', 'Acquis', 'Pris', 'Réservés', 'Solde',
    ]);
    expect(cells('.ant-table-tbody .ant-table-row td')).toHaveLength(8);
    // Only the first column of each counter carries the separator.
    expect(container.querySelectorAll('.ant-table-tbody .ant-table-row td.bucket-start')).toHaveLength(2);
});

test('filters the table with the name search in the salarié header', async () => {
    (api.prepareLeave as jest.Mock).mockResolvedValue({ data: { status: 'ready', issues: [], balances: {
        7: { n: { balance: 2.5 }, n1: { balance: 10 }, older: { balance: 0 }, available: 12.5 },
        8: { n: { balance: 2.5 }, n1: { balance: 0 }, older: { balance: 0 }, available: 2.5 },
    } } });
    const { container } = render(
        <MemoryRouter initialEntries={['/app/reports/pay-france/1/leave']}>
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <PaidLeaveTab period={{ id: 1, status: 'draft', start_date: '2026-08-01', end_date: '2026-08-31', worked_hours: [
                    { employee_id: 7, employee: { name: 'DE FOUQUIÈRES Arthur' } },
                    { employee_id: 8, employee: { name: 'BA Amadou' } },
                ] } as any} />
            </AppContext.Provider>
        </MemoryRouter>
    );
    await screen.findByText('DE FOUQUIÈRES Arthur');
    const input = container.querySelector('.employee-header-search input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'amadou' } });
    expect(screen.queryByText('DE FOUQUIÈRES Arthur')).toBeNull();
    expect(screen.getByText('BA Amadou')).toBeTruthy();
});

test('announces the dates each counter covers and flags rights past their deadline', async () => {
    (api.prepareLeave as jest.Mock).mockResolvedValue({ data: {
        status: 'ready', issues: [],
        reference_periods: {
            n: { start: '2026-06-01', end: '2027-05-31', expires_at: '2028-05-31' },
            n1: { start: '2025-06-01', end: '2026-05-31', expires_at: '2027-05-31' },
        },
        balances: { 7: { n: { balance: 2.5 }, n1: { balance: 0 }, older: { balance: 4 }, available: 12.5, expired: 4 } },
    } });
    const { container } = mount();
    await screen.findByText('12,5');
    expect(Array.from(container.querySelectorAll('.bucket-range')).map((node) => node.textContent)).toEqual([
        '01/06/2025 au 31/05/2026, à prendre avant le 31/05/2027',
        '01/06/2026 au 31/05/2027, à prendre avant le 31/05/2028',
    ]);
    expect(screen.getByText('Périmés')).toBeTruthy();
    expect(container.querySelector('.expired-days')?.textContent).toBe('4');
});

test('hides the expired column until an establishment sets a deadline', async () => {
    const { container } = mount();
    await screen.findByText('16,5');
    expect(screen.queryByText('Périmés')).toBeNull();
    expect(container.querySelector('.bucket-range')).toBeNull();
});

test('shows leave days with the two decimals payroll counters use', async () => {
    (api.prepareLeave as jest.Mock).mockResolvedValue({ data: { status: 'ready', issues: [], balances: {
        7: { n: { acquired: 6.58333333, balance: 6.58333333 }, n1: { balance: 0 }, older: { balance: 0 }, available: 6.58333333 },
    } } });
    mount();
    expect(await screen.findAllByText('6,58')).toHaveLength(3);
    expect(screen.queryByText('6,5833')).toBeNull();
});

test('reads the ledger history in payroll words', async () => {
    (api.fetchLeaveHistory as jest.Mock).mockResolvedValue({ data: { movements: [
        { id: 1, effective_date: '2026-06-30', source_key: 'accrual:2026-06', kind: 'accrual', quantity: 2.5, reason: 'Acquisition mensuelle CP' },
        { id: 2, effective_date: '2026-08-01', source_key: 'opening:acquired', kind: 'opening', quantity: 10, reason: 'Bulletin de juillet' },
        { id: 3, effective_date: '2027-02-05', source_key: 'planning:2027-02-05', kind: 'reservation', quantity: -2, reason: 'Congé payé approuvé dans le planning' },
        { id: 4, effective_date: '2026-08-31', source_key: 'accrual:2026-08', kind: 'accrual', quantity: 2.5, reason: 'Acquisition mensuelle CP' },
    ] } });
    mount();
    await screen.findByText('16,5');
    await openActions();
    fireEvent.click(screen.getByText('Historique'));
    expect(await screen.findByText('Acquisition de juin 2026')).toBeTruthy();
    expect(screen.getByText('Solde de départ, droits acquis')).toBeTruthy();
    expect(screen.getByText('Congé réservé au planning du 05/02/2027')).toBeTruthy();
    expect(screen.queryByText('accrual:2026-06')).toBeNull();
    // Newest first, so the last thing that happened to the counter is on top.
    const dates = Array.from(document.querySelectorAll('.ant-modal-body .ant-table-row td:first-child')).map((cell) => cell.textContent);
    expect(dates).toEqual(['05/02/2027', '31/08/2026', '01/08/2026', '30/06/2026']);
});

test('marks a counter that someone corrected by hand', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: { reference_month: 6 }, can_prepare: false } });
    (api.fetchLeaveBalances as jest.Mock).mockResolvedValue({ data: { balances: { 7: {
        n: { acquired: 12, taken: 0, reserved: 0, balance: 12 },
        manual: [
            { kind: 'opening', quantity: 12, effective_date: '2026-06-01', reference_start: '2025-06-01', reason: 'Repris du bulletin de mai 2026' },
            { kind: 'consumption', quantity: -2, effective_date: '2026-07-20', reason: 'Jour oublié par la paie' },
        ],
    } }, issues: [] } });
    let view: any;
    await act(async () => { view = mount('locked'); });
    const flag = view.container.querySelector('.anticon-warning');
    expect(flag).toBeTruthy();
    fireEvent.mouseEnter(flag as Element);
    expect(await screen.findByText('Saisi à la main')).toBeTruthy();
    // The period the balance belongs to is what tells N-1 from N.
    expect(screen.getByText(/Solde de départ \(période du 01\/06\/2025\) : 12 j acquis le 01\/06\/2026 — Repris du bulletin de mai 2026/)).toBeTruthy();
    expect(screen.getByText(/2 j retirés du solde le 20\/07\/2026 — Jour oublié par la paie/)).toBeTruthy();
});

test('a counter the calculation produced alone carries no marker', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: { reference_month: 6 }, can_prepare: false } });
    (api.fetchLeaveBalances as jest.Mock).mockResolvedValue({ data: { balances: { 7: {
        n: { acquired: 2.5, taken: 0, reserved: 0, balance: 2.5 }, manual: [],
    } }, issues: [] } });
    let view: any;
    await act(async () => { view = mount('locked'); });
    expect(view.container.querySelector('.anticon-warning')).toBeNull();
});
test('a taken cell says where its days come from', async () => {
    // One "Pris" mixes the payslip, the planning and the hand. On a N-1 that received a solde
    // de départ, that read as the balance having been saved wrong (BUG-4975).
    (api.prepareLeave as jest.Mock).mockResolvedValue({ data: {
        status: 'ready', issues: [],
        reference_periods: { n: { start: '2026-06-01', end: '2027-05-31' }, n1: { start: '2025-06-01', end: '2026-05-31' } },
        balances: { 7: {
            n: { acquired: 7.5, taken: 1, reserved: 0, balance: 6.5 },
            n1: { acquired: 25, taken: 20, reserved: 0, balance: 5 },
            older: { balance: 0 }, available: 11.5,
            manual: [{ source: 'opening:taken', kind: 'consumption', quantity: -3, effective_date: '2026-06-01', reference_start: '2025-06-01' }],
        } },
    } });
    mount();
    const cell = (await screen.findByText('20')).closest('.taken-cell') as HTMLElement;
    expect(cell).toBeTruthy();
    await act(async () => { fireEvent.mouseEnter(cell); });
    expect(await screen.findByText('17 posés au planning · 3 repris du bulletin')).toBeTruthy();
    expect(screen.getByText(/imputés sur les droits les plus anciens en premier/)).toBeTruthy();
});
