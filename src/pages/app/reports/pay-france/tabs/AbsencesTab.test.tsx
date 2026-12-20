import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AbsencesTab from './AbsencesTab';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchAbsences: jest.fn(), fetchAbsenceTypes: jest.fn() }));
jest.mock('@/utils', () => ({ handleError: jest.fn() }));
jest.mock('../types', () => ({
    ...(jest.requireActual('../types') as any),
    getEmployeeName: () => ({ firstname: 'Kamel', lastname: 'Abib', fullName: 'ABIB Kamel', category: 'Administrateur' }),
}));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (api.fetchAbsences as jest.Mock).mockResolvedValue({ data: { absences: [] } });
    (api.fetchAbsenceTypes as jest.Mock).mockResolvedValue({ data: { absence_types: [] } });
});

test('says the figures are what the planning holds for this period', async () => {
    await act(async () => {
        render(
            <MemoryRouter initialEntries={['/app/reports/pay-france/1/absences']}>
                <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                    <AbsencesTab period={{ id: 1, status: 'draft', start_date: '2026-08-01', end_date: '2026-08-31', worked_hours: [] } as any} />
                </AppContext.Provider>
            </MemoryRouter>
        );
    });
    // Without this, 11 days here against empty leave counters reads as a contradiction.
    expect(screen.getByText(/Absences posées au planning du 01\/08\/2026 au 31\/08\/2026/)).toBeTruthy();
});

test('the expand toggle keeps its column narrow', async () => {
    (api.fetchAbsences as jest.Mock).mockResolvedValue({ data: { absences: [] } });
    let view: any;
    await act(async () => {
        view = render(
            <MemoryRouter initialEntries={['/app/reports/pay-france/1/absences']}>
                <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                    <AbsencesTab period={{ id: 1, status: 'draft', start_date: '2026-08-01', end_date: '2026-08-31', worked_hours: [{ employee_id: 7 }] } as any} />
                </AppContext.Provider>
            </MemoryRouter>
        );
    });
    // One glyph wide, rather than the default that pushed the names across the table.
    const first = view.container.querySelector('colgroup col') as HTMLElement;
    expect(first.style.width).toBe('40px');
});
