import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import ExportsTab from './ExportsTab';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchExports: jest.fn() }));

const row = (over: any = {}) => ({
    id: 1, status: 'ready', format: 'xlsx', split_by_section: false, section_id: null,
    filename: 'paie.xlsx', blocked_by: null, messages: null,
    acknowledged_leave: false, acknowledged_inputs: false, requested_by: 99,
    requested_by_name: 'Camille Test', created_at: '2026-09-20T08:30:00+00:00',
    download_url: 'reports/download?path=x', ...over,
});

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
});

const mount = async (exports: any[]) => {
    (api.fetchExports as jest.Mock).mockResolvedValue({ data: { exports } });
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42', sections: [] } } as any}>
                <ExportsTab period={{ id: 13765 } as any} />
            </AppContext.Provider>
        );
    });

    return view;
};

test('lists what was handed to payroll, by whom and when', async () => {
    await mount([row()]);
    expect(screen.getByText('Camille Test')).toBeTruthy();
    expect(screen.getByText('Prêt')).toBeTruthy();
    expect(screen.getByText('Télécharger')).toBeTruthy();
});

test('says on the row itself what was waived to produce the file', async () => {
    await mount([row({ acknowledged_leave: true, acknowledged_inputs: true })]);
    // The dialog is long gone; the history is where that stays readable.
    expect(screen.getByText('Exporté malgré : congés incomplets, saisies de paie manquantes')).toBeTruthy();
});

test('a file that is not ready offers no download', async () => {
    await mount([row({ status: 'failed', download_url: null, messages: ['Rapport introuvable.'] })]);
    expect(screen.getByText('Échoué')).toBeTruthy();
    expect(screen.queryByText('Télécharger')).toBeNull();
});

test('an establishment that never exported sees so', async () => {
    await mount([]);
    expect(screen.getByText('Aucun export sur cette période.')).toBeTruthy();
});

test('a file carrying only some salariés says how many', async () => {
    await mount([row({ employee_ids: [5, 9] }), row({ id: 2, employee_ids: [12] })]);
    expect(screen.getByText('Excel · 2 salariés choisis')).toBeTruthy();
    expect(screen.getByText('Excel · 1 salarié choisi')).toBeTruthy();
});
