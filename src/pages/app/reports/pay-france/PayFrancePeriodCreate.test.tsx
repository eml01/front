import React from 'react';
import { act } from 'react-dom/test-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import PayFrancePeriodCreate from './PayFrancePeriodCreate';
import AppContext from '@/pages/app/context';
import * as api from './api';
import { showPayrollError } from './components/PayrollError';

jest.mock('axios', () => ({ get: jest.fn(() => Promise.resolve({ data: { userCategories: [] } })) }));
jest.mock('./api', () => ({ fetchConfig: jest.fn(), createPeriod: jest.fn(), calculatePeriod: jest.fn(), updatePeriod: jest.fn(), deletePeriod: jest.fn() }));
jest.mock('./components/PayrollError', () => ({ showPayrollError: jest.fn() }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }), initReactI18next: { type: '3rdParty', init: () => undefined } }));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (api.fetchConfig as jest.Mock).mockResolvedValue({ data: { config: null } });
    (api.createPeriod as jest.Mock).mockResolvedValue({ data: { period: { id: 13817 } } });
});

const create = async () => {
    const onCreated = jest.fn();
    await act(async () => {
        render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '8618' }, dispatch: jest.fn() } as any}>
                <PayFrancePeriodCreate visible onClose={jest.fn()} onCreated={onCreated} />
            </AppContext.Provider>
        );
    });
    await act(async () => {
        fireEvent.click(screen.getByText('Créer la période'));
        // Lets the create, then the calculation, settle.
        await new Promise((resolve) => setTimeout(resolve, 0));
    });

    return onCreated;
};

test('a refused first calculation still lists the period and says why, so a retry cannot create it twice', async () => {
    const refusal = { response: { status: 422, data: { errors: { clocking: ['Pointage du 05/09/2026 : la fin (12:59) précède le début (13:00).'] } } } };
    (api.calculatePeriod as jest.Mock).mockRejectedValue(refusal);

    const onCreated = await create();

    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(api.createPeriod).toHaveBeenCalledTimes(1);
    expect(api.calculatePeriod).toHaveBeenCalledWith('8618', 13817);
    expect(showPayrollError).toHaveBeenCalledWith(refusal, 'Période créée, mais son calcul est impossible');
});

test('a refused creation says why instead of a bare toast, and lists nothing', async () => {
    // BUG-4983: a manager of only some sites gets a 403 without a message.
    const refusal = { response: { status: 403, data: { message: '' } } };
    (api.createPeriod as jest.Mock).mockRejectedValue(refusal);

    const onCreated = await create();

    expect(showPayrollError).toHaveBeenCalledWith(refusal, 'Création de la période impossible');
    expect(api.calculatePeriod).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
});

test('a calculated period closes the form without any error', async () => {
    (api.calculatePeriod as jest.Mock).mockResolvedValue({ data: {} });

    const onCreated = await create();

    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(showPayrollError).not.toHaveBeenCalled();
});
