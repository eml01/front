import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen, fireEvent } from '@testing-library/react';
import OvertimeRestCard from './OvertimeRestCard';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchConfig: jest.fn(), updateConfig: jest.fn() }));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (api.updateConfig as jest.Mock).mockResolvedValue({ data: {} });
});

const mount = async (config: any = null, absence_types: any[] = []) => {
    (api.fetchConfig as jest.Mock).mockResolvedValue({ data: { config, absence_types } });
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <OvertimeRestCard />
            </AppContext.Provider>
        );
    });

    return view;
};

test('an establishment with no configuration starts on the statutory defaults', async () => {
    await mount();
    expect((screen.getByLabelText('Premier jour de la semaine de paie') as HTMLInputElement).closest('.ant-form-item')?.textContent).toContain('Lundi');
    expect(screen.getByLabelText('Règlement des heures supplémentaires').closest('.ant-form-item')?.textContent).toContain('Payées');
});

test('records the parameters that drive the Heures and Repos tabs', async () => {
    await mount({ week_start_day: 7, overtime_settlement: 'paid', annual_contingent: 180, company_headcount: 35 });
    await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
    expect(api.updateConfig).toHaveBeenCalledWith('42', expect.objectContaining({
        week_start_day: 7, overtime_settlement: 'paid', annual_contingent: 180, company_headcount: 35, rest_absence_rules: {},
    }));
});

test('replacing pay with rest cannot be recorded without the agreement behind it', async () => {
    await mount({ week_start_day: 1, overtime_settlement: 'rest', rcr_basis: null });
    await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
    expect(api.updateConfig).not.toHaveBeenCalled();
    expect(screen.getByText('Indiquez l’accord ou la décision qui autorise le remplacement.')).toBeTruthy();
});

test('an absence with no counter chosen is not sent as a recovery', async () => {
    await mount(
        { week_start_day: 1, overtime_settlement: 'paid', rest_absence_rules: { '9': 'rcr' } },
        [{ dayoff_type_id: 9, name: 'Récup' }, { dayoff_type_id: 10, name: 'Formation' }],
    );
    await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
    expect((api.updateConfig as jest.Mock).mock.calls[0][1].rest_absence_rules).toEqual({ '9': 'rcr' });
});
