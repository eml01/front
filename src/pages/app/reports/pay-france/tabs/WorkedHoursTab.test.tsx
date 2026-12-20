import React from 'react';
import { render } from '@testing-library/react';
import { act } from 'react-dom/test-utils';
import { MemoryRouter } from 'react-router-dom';
import WorkedHoursTab from './WorkedHoursTab';
import AppContext from '@/pages/app/context';
import { fetchConfig } from '../api';

jest.mock('../api', () => ({ fetchConfig: jest.fn(), saveEmployeeNote: jest.fn() }));
jest.mock('@/utils', () => ({ handleError: jest.fn() }));
jest.mock('../types', () => ({ getEmployeeName: () => ({ firstname: 'Camille', lastname: 'Test', fullName: 'Camille Test', category: '' }) }));

test('totals each visible rate tier once across several employees', async () => {
    (fetchConfig as jest.Mock).mockResolvedValue({ data: {
        complementary_slots: [{ slot_number: 1, rate_percent: 10 }],
    } });
    const worked_hours = [1, 2].map((id) => ({
        employee_id: id, contract_hours: 35, worked_hours: 30, normal_hours: 30,
        missing_hours: 5, holiday_hours: 0, daily_details: [],
        overtime_results: [{ slot_type: 'complementary', slot_number: 1, hours: id === 2 ? 1.4 : 0 }],
        night_breakdown: [{ slot_number: 1, hours: id === 2 ? 9 : 0, rate_percent: 5, range_start: '21:00', range_end: '22:00' }],
    }));
    let container: HTMLElement;
    await act(async () => { ({ container } = render(
        <MemoryRouter initialEntries={['/app/reports/pay-france/1/hours']}>
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <WorkedHoursTab period={{ id: 1, status: 'draft', worked_hours } as any} refresh={jest.fn()} />
            </AppContext.Provider>
        </MemoryRouter>
    )); });
    {
        const cells = Array.from(container.querySelectorAll('.totals-row td')).map((cell) => cell.textContent);
        expect(cells).toContain('1h24');
        expect(cells).toContain('9h00');
        expect(cells).toContain('60h00');
        expect(cells).not.toContain('2h48');
        expect(cells).not.toContain('18h00');
    }
});

test('a comment reads under the name and no longer holds a column open', async () => {
    (fetchConfig as jest.Mock).mockResolvedValue({ data: {} });
    const worked_hours = [
        { employee_id: 1, contract_hours: 35, worked_hours: 35, normal_hours: 35, missing_hours: 0, holiday_hours: 0, daily_details: [], overtime_results: [], night_breakdown: [], comment: 'Arrêt maladie du 3 au 7' },
        { employee_id: 2, contract_hours: 35, worked_hours: 35, normal_hours: 35, missing_hours: 0, holiday_hours: 0, daily_details: [], overtime_results: [], night_breakdown: [] },
    ];
    let container: HTMLElement;
    await act(async () => { ({ container } = render(
        <MemoryRouter initialEntries={['/app/reports/pay-france/1/hours']}>
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <WorkedHoursTab period={{ id: 1, status: 'draft', worked_hours } as any} refresh={jest.fn()} />
            </AppContext.Provider>
        </MemoryRouter>
    )); });

    // No column of its own, in the header or in the totals.
    expect(Array.from(container!.querySelectorAll('thead th')).map((th) => th.textContent)).not.toContain('Commentaire');
    const highlighted = container!.querySelectorAll('.employee-comment');
    expect(highlighted.length).toBe(1);
    expect(highlighted[0].textContent).toBe('Arrêt maladie du 3 au 7');
    // One icon per row while the report is a draft, marked on the row that carries a comment.
    expect(container!.querySelectorAll('.comment-icon').length).toBe(2);
    expect(container!.querySelectorAll('.comment-icon.has-comment').length).toBe(1);
    // The header and the body still line up.
    const headerCells = container!.querySelectorAll('thead .header-row-1 th').length;
    expect(container!.querySelectorAll('.data-row')[0].querySelectorAll('td').length).toBe(headerCells);
    expect(container!.querySelectorAll('.totals-row td').length).toBe(headerCells);
});

test('a closed report shows no icon on the salariés without a comment', async () => {
    (fetchConfig as jest.Mock).mockResolvedValue({ data: {} });
    const worked_hours = [
        { employee_id: 1, contract_hours: 35, worked_hours: 35, normal_hours: 35, missing_hours: 0, holiday_hours: 0, daily_details: [], overtime_results: [], night_breakdown: [], comment: 'Vu avec la paie' },
        { employee_id: 2, contract_hours: 35, worked_hours: 35, normal_hours: 35, missing_hours: 0, holiday_hours: 0, daily_details: [], overtime_results: [], night_breakdown: [] },
    ];
    let container: HTMLElement;
    await act(async () => { ({ container } = render(
        <MemoryRouter initialEntries={['/app/reports/pay-france/1/hours']}>
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <WorkedHoursTab period={{ id: 1, status: 'locked', worked_hours } as any} refresh={jest.fn()} />
            </AppContext.Provider>
        </MemoryRouter>
    )); });
    expect(container!.querySelectorAll('.comment-icon').length).toBe(1);
    expect(container!.querySelectorAll('.employee-comment').length).toBe(1);
});
