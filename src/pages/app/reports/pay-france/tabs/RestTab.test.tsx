import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RestTab from './RestTab';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchRestBalances: jest.fn(), fetchRestHistory: jest.fn(), fetchRestStatements: jest.fn(), prepareRest: jest.fn(), saveRestMovement: jest.fn() }));
jest.mock('../types', () => ({ getEmployeeName: (employee: any) => ({ fullName: employee?.name ?? 'Camille Test' }) }));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
});
beforeEach(() => jest.clearAllMocks());

const mount = async (status = 'draft', activeSection?: string) => {
    let view: any;
    await act(async () => {
        view = render(
            <MemoryRouter initialEntries={['/app/reports/pay-france/1/rest']}>
                <AppContext.Provider value={{ state: { activeDepartmentId: '42', activeSection } } as any}>
                    <RestTab period={{ id: 1, status, start_date: '2026-08-01', end_date: '2026-08-31', worked_hours: [{ employee_id: 7 }] } as any} />
                </AppContext.Provider>
            </MemoryRouter>
        );
    });

    return view;
};

test('shows the rest owed and what is left of the contingent', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: {
        balances: { 7: { rcr: { credited: 6.5, taken: 2, balance: 4.5 }, cor: { credited: 1, taken: 0, balance: 1 } } },
        settlement: { settlement: 'rest', contingent: 220, issues: [], employees: { 7: { contingent_used: 12, contingent_left: 208 } } },
    } });
    const { container } = await mount();
    expect(screen.getByText(/remplacées par du repos/)).toBeTruthy();
    const cells = Array.from(container.querySelectorAll('.ant-table-tbody .ant-table-row td')).map((cell) => cell.textContent);
    expect(cells).toContain('6,5');
    expect(cells).toContain('4,5');
    expect(cells).toContain('12');
    expect(cells).toContain('208');
});

test('names what is missing instead of crediting a silent zero', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: {
        balances: {},
        settlement: { settlement: 'paid', contingent: 220, employees: {} },
        issues: ['Salarié #7 : le contingent annuel est dépassé, mais l’effectif de l’entreprise n’est pas renseigné.'],
    } });
    await mount();
    expect(screen.getByText('1 salarié(s) nécessitent une information')).toBeTruthy();
    expect(screen.getByText(/l’effectif de l’entreprise n’est pas renseigné/)).toBeTruthy();
});

test('a closed report shows its frozen rest without a contingent column', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: {
        balances: { 7: { rcr: { credited: 5, taken: 0, balance: 5 }, cor: { credited: 0, taken: 0, balance: 0 } } },
        settlement: null,
    } });
    await mount('locked');
    expect(screen.getByText('Repos enregistrés à la clôture du rapport.')).toBeTruthy();
    expect(screen.queryByText('Contingent restant')).toBeNull();
});

test('brings a draft report up to date, and only reads the others', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: { balances: {}, settlement: null, can_prepare: true, issues: [] } });
    (api.prepareRest as jest.Mock).mockResolvedValue({ data: {
        balances: { 7: { rcr: { credited: 5, taken: 3, balance: 2 }, cor: { credited: 0, taken: 0, balance: 0 } } },
        settlement: { settlement: 'rest', contingent: 220, employees: { 7: { contingent_used: 0, contingent_left: 220 } } },
        taken: { 7: { rcr: 3 } },
        issues: [],
    } });
    const { container } = await mount();
    expect(api.prepareRest).toHaveBeenCalledWith('42', 1);
    // The three hours taken in the planning already left the counter.
    const cells = Array.from(container.querySelectorAll('.ant-table-tbody .ant-table-row td')).map((cell) => cell.textContent);
    expect(cells).toContain('3');
    expect(cells).toContain('2');
});

test('a read-only access never moves a counter', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: { balances: {}, settlement: null, can_prepare: false, issues: [] } });
    await mount();
    expect(api.prepareRest).not.toHaveBeenCalled();
});

test('shows when the rest is due and flags the ones past two months', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: { balances: {}, deadlines: {}, settlement: null, can_prepare: true, issues: [] } });
    (api.prepareRest as jest.Mock).mockResolvedValue({ data: {
        balances: { 7: { rcr: { credited: 10, taken: 0, balance: 10 }, cor: { credited: 0, taken: 0, balance: 0 } } },
        deadlines: { 7: { rcr: { hours: 10, opened_at: '2026-06-30', due_at: '2026-08-30', overdue: true } } },
        settlement: { settlement: 'rest', contingent: 220, employees: {} },
        taken: {},
        issues: [],
    } });
    const { container } = await mount();
    expect(screen.getByText('1 salarié(s) ont un repos à prendre depuis plus de deux mois')).toBeTruthy();
    expect(container.querySelector('.due-late')?.textContent).toBe('30/08/2026');
    // The counter still holds its hours: going past the date takes nothing away.
    const cells = Array.from(container.querySelectorAll('.ant-table-tbody .ant-table-row td')).map((cell) => cell.textContent);
    expect(cells).toContain('10');
    // No obligation on the counter that stayed under seven hours.
    expect(container.querySelectorAll('.no-deadline').length).toBe(1);
});

test('downloads the payslip annex for the report', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: { balances: {}, deadlines: {}, settlement: null, can_prepare: false, issues: [] } });
    (api.fetchRestStatements as jest.Mock).mockResolvedValue({ data: new Blob(['%PDF-1.7'], { type: 'application/pdf' }) });
    (window.URL as any).createObjectURL = jest.fn(() => 'blob:annexe');
    (window.URL as any).revokeObjectURL = jest.fn();
    await mount();
    fireEvent.click(screen.getByText('Annexe au bulletin de paie'));
    await act(async () => { fireEvent.click(await screen.findByText('Un fichier par salarié (.zip)')); });
    // One file per salarié, because a payslip is handed over one at a time.
    expect(api.fetchRestStatements).toHaveBeenCalledWith('42', 1, true);
});

test('marks the salariés a store shares with another one', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: {
        balances: { 7: { rcr: { credited: 5, taken: 0, balance: 5 }, cor: { credited: 0, taken: 0, balance: 0 } } },
        settlement: null,
        shared_employee_ids: [7],
    } });
    // Without a store chosen the report is the whole department: nothing is shared with anyone.
    const { unmount } = await mount('locked');
    expect(screen.queryByText('multi-magasins')).toBeNull();
    unmount();
    // Read as one store, the counter is still the salarié's whole entitlement, so it says so.
    await mount('locked', '31');
    expect(screen.getByText('multi-magasins')).toBeTruthy();
});

test('an empty counter reads as nothing, not as a task, when overtime is paid', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: {
        balances: {},
        deadlines: {},
        settlement: { settlement: 'paid', contingent: 220, employees: {} },
        can_prepare: false,
        issues: [],
    } });
    const { container } = await mount();
    // Nothing is owed and nothing has to be set up: the cells say so with a dash.
    const cells = Array.from(container.querySelectorAll('.ant-table-tbody .ant-table-row td')).map((cell) => cell.textContent);
    expect(cells).toContain('—');
    expect(cells).not.toContain('À initialiser');
    expect(screen.getByText(/il n’y a rien à faire ici/)).toBeTruthy();
});

test('searching the name narrows the table', async () => {
    (api.fetchRestBalances as jest.Mock).mockResolvedValue({ data: { balances: {}, deadlines: {}, settlement: null, can_prepare: false, issues: [] } });
    let view: any;
    await act(async () => {
        view = render(
            <MemoryRouter initialEntries={['/app/reports/pay-france/1/rest']}>
                <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                    <RestTab period={{ id: 1, status: 'locked', start_date: '2026-08-01', end_date: '2026-08-31', worked_hours: [
                        { employee_id: 7, employee: { name: 'ABIB Kamel' } },
                        { employee_id: 8, employee: { name: 'HAMADI Djalel' } },
                    ] } as any} />
                </AppContext.Provider>
            </MemoryRouter>
        );
    });
    expect(view.container.querySelectorAll('.ant-table-tbody .ant-table-row').length).toBe(2);
    fireEvent.change(view.container.querySelector('.employee-header-search input') as Element, { target: { value: 'kame' } });
    const rows = view.container.querySelectorAll('.ant-table-tbody .ant-table-row');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('ABIB Kamel');
});
